'use client';

import { useState } from 'react';
import { indiaDate, type ReviewPage } from '@/lib/shared';
import { StarRow } from './Star';
import { usePosted } from './Posted';

export function ReviewList({ slug, first }: { slug: string; first: ReviewPage }) {
  const [extra, setExtra] = useState<ReviewPage | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const posted = usePosted();

  const seen = new Set<string>();
  const reviews = [...first.reviews, ...(extra?.reviews ?? [])].filter((r) => !seen.has(r.id) && seen.add(r.id));
  const cursor = extra ? extra.nextCursor : first.nextCursor;

  async function loadMore() {
    setState('loading');
    try {
      const response = await fetch(`/api/restaurants/${slug}/reviews?cursor=${cursor}`, {
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error();
      const page: ReviewPage = await response.json();
      setExtra((now) => ({ reviews: [...(now?.reviews ?? []), ...page.reviews], nextCursor: page.nextCursor }));
      setState('idle');
    } catch {
      setState('failed');
    }
  }

  return (
    <>
      <ul>
        {reviews.map((review) => (
          <li key={review.id} className={review.id === posted ? 'review mine' : 'review'}>
            <div className="review-top">
              <span className="review-name">{review.name}</span>
              <time dateTime={review.createdAt}>{indiaDate(review.createdAt)}</time>
            </div>
            <p className="review-place">
              {review.cuisine}, {review.area}
            </p>
            <p className="review-stars">
              <StarRow label="Food" rating={review.foodRating} />
              <StarRow label="Restaurant" rating={review.restaurantRating} />
            </p>
            {review.body && <p className="review-body">{review.body}</p>}
          </li>
        ))}
      </ul>
      {cursor && (
        <div className="more">
          <button className="button plain" onClick={loadMore} disabled={state === 'loading'}>
            {state === 'loading' ? 'Loading…' : 'Load more reviews'}
          </button>
          {state === 'failed' && (
            <p className="error" role="alert">
              More reviews didn’t load. Check your connection and try again.
            </p>
          )}
        </div>
      )}
    </>
  );
}
