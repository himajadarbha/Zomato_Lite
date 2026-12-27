import 'server-only';
import { createHmac } from 'node:crypto';

/** Turns an identifier into a code that cannot be reversed without the secret. */
export function hash(kind: 'device' | 'network', value: string): string {
  const secret = process.env.HASH_SECRET || `derived:${process.env.DATABASE_URL}`;
  return createHmac('sha256', secret).update(`${kind}:${value}`).digest('hex');
}

/** Only accept writes from the app's own pages. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function networkAddress(request: Request): string {
  // Vercel sets this header itself, so visitors cannot fake it there.
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  // One IPv6 connection owns billions of addresses, so group them by their first half.
  return ip.includes(':') && !ip.includes('.') ? ip.split(':').slice(0, 4).join(':') : ip;
}

/** The QR code's tag, such as "table" or "bill". */
export function cleanSource(value: unknown): string | null {
  return typeof value === 'string' && /^[a-z0-9-]{1,30}$/.test(value) ? value : null;
}

/** Reads a small JSON object, or returns null if it is too large or not an object. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (text.length > 10_000) return null;
    const data = JSON.parse(text);
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export function logError(event: string, error: unknown) {
  // Message only: never the request, which could hold a comment or name.
  const { message, code } = (error ?? {}) as { message?: string; code?: string };
  console.error(JSON.stringify({ event, code, message }));
}
