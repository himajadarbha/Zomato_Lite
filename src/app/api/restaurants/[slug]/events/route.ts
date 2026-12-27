import { recordEvent } from '@/lib/events';
import { cleanSource, isSameOrigin, readJson } from '@/lib/request';

const ALLOWED = new Set(['restaurant_viewed', 'review_form_opened']);

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const data = isSameOrigin(request) ? await readJson(request) : null;
  if (!data || typeof data.name !== 'string' || !ALLOWED.has(data.name)) {
    return new Response(null, { status: 400 });
  }
  await recordEvent((await params).slug, data.name, cleanSource(data.source));
  return new Response(null, { status: 204 });
}
