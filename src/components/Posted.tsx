'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { forgetPosted, readPosted, track } from '@/lib/browser';

const PostedContext = createContext<string | null>(null);

/** The id of the review this diner has just published, if any. */
export const usePosted = () => useContext(PostedContext);

/** Shows the thank-you message once, and marks the diner's own review in the list. */
export function PostedProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [posted, setPosted] = useState<string | null>(null);

  useEffect(() => {
    const id = readPosted();
    if (id) {
      setPosted(id);
      window.scrollTo(0, 0);
    }
    // Cleared on the next tick, because React runs effects twice in development.
    const timer = setTimeout(forgetPosted, 0);
    track(slug, 'restaurant_viewed');
    return () => clearTimeout(timer);
  }, [slug]);

  return (
    <PostedContext value={posted}>
      <div role="status">{posted && <p className="notice">Thanks, your review is live.</p>}</div>
      {children}
    </PostedContext>
  );
}
