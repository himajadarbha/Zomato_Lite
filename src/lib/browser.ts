'use client';

// Browser storage can be switched off, so every use is optional.
const SOURCE = 'bistro-source';
const POSTED = 'bistro-posted';

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Nothing to do: the page works without it.
  }
}

/** The QR code's tag from ?src=, remembered while the diner moves between pages. */
export function getSource(): string | null {
  const fromUrl = new URLSearchParams(window.location.search).get('src');
  if (fromUrl) write(SOURCE, fromUrl);
  return fromUrl ?? read(SOURCE);
}

export function track(slug: string, name: 'restaurant_viewed' | 'review_form_opened') {
  void fetch(`/api/restaurants/${slug}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, source: getSource() }),
    keepalive: true,
  }).catch(() => {});
}

export const rememberPosted = (id: string) => write(POSTED, id);
export const readPosted = () => read(POSTED);
export const forgetPosted = () => write(POSTED, null);
