import { randomUUID } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { cookies } from 'next/headers';
import { after } from 'next/server';
import { recordEvent } from '@/lib/events';
import { getReviews, parseCursor } from '@/lib/queries';
import { cleanSource, hash, isSameOrigin, logError, networkAddress, readJson } from '@/lib/request';
import { submitReview, validate } from '@/lib/submit';

type Params = { params: Promise<{ slug: string }> };

const DEVICE_COOKIE = 'bistro_device';
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

export async function GET(request: Request, { params }: Params) {
  const { slug } = await params;
  const raw = new URL(request.url).searchParams.get('cursor');
  const cursor = raw ? parseCursor(raw) : null;
  if (raw && !cursor) return Response.json({ error: 'bad_cursor' }, { status: 400 });
  try {
    return Response.json(await getReviews(slug, cursor));
  } catch (error) {
    logError('reviews_read_failed', error);
    return Response.json({ error: 'server_error' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Params) {
  const { slug } = await params;
  if (!isSameOrigin(request)) return Response.json({ error: 'wrong_origin' }, { status: 403 });

  const data = await readJson(request);
  const source = cleanSource(data?.source);
  const fail = (status: number, body: Record<string, unknown>) => {
    after(() => recordEvent(slug, 'review_submit_failed', source, { code: status }));
    return Response.json(body, { status });
  };

  const checked = validate(data ?? {});
  if ('errors' in checked) return fail(400, { error: 'invalid', fields: checked.errors });

  const jar = await cookies();
  const saved = jar.get(DEVICE_COOKIE)?.value;
  const device = saved && UUID.test(saved) ? saved : randomUUID();
  jar.set(DEVICE_COOKIE, device, {
    httpOnly: true,
    sameSite: 'lax',
    secure: new URL(request.headers.get('origin')!).protocol === 'https:',
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  });

  try {
    const outcome = await submitReview(checked.input, {
      slug,
      deviceHash: hash('device', device),
      networkHash: hash('network', networkAddress(request)),
      source,
    });

    switch (outcome.kind) {
      case 'not_found':
        return fail(404, { error: 'not_found' });
      case 'invalid':
        return fail(400, { error: 'invalid', fields: outcome.errors });
      case 'device_limit':
        return fail(409, { error: 'already_reviewed' });
      case 'network_limit':
        return fail(429, { error: 'too_many' });
    }

    const { status, review } = outcome.result;
    if (status === 'published') {
      revalidatePath(`/restaurant/${slug}`);
      revalidateTag('restaurants', { expire: 0 });
    }
    if (outcome.kind === 'created') {
      after(() =>
        recordEvent(slug, 'review_submitted', source, {
          status,
          cuisine: review.cuisine,
          area: review.area,
          has_comment: review.body !== null,
        }),
      );
    }
    return Response.json(outcome.result, { status: outcome.kind === 'created' ? 201 : 200 });
  } catch (error) {
    logError('review_submit_failed', error);
    return fail(500, { error: 'server_error' });
  }
}
