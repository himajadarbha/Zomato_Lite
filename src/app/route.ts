import { redirect } from 'next/navigation';
import { cleanSource } from '@/lib/request';
import { DEFAULT_SLUG } from '@/lib/shared';

/** The home address opens the restaurant page and keeps the QR code's tag. */
export function GET(request: Request) {
  const source = cleanSource(new URL(request.url).searchParams.get('src'));
  redirect(`/restaurant/${DEFAULT_SLUG}${source ? `?src=${source}` : ''}`);
}
