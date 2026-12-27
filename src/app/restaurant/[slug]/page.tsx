import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { PostedProvider } from '@/components/Posted';
import { ReviewList } from '@/components/ReviewList';
import { Scene } from '@/components/Scene';
import { getRestaurant, getReviews } from '@/lib/queries';
import { scoreWord } from '@/lib/shared';

// The page is cached for up to 60 seconds, and refreshed at once when a review is published.
export const revalidate = 60;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };

const load = cache(getRestaurant);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const restaurant = await load((await params).slug);
  return { title: { absolute: restaurant ? `${restaurant.name} reviews` : 'Page not found' } };
}

export default async function RestaurantPage({ params }: Props) {
  const { slug } = await params;
  const restaurant = await load(slug);
  if (!restaurant) notFound();
  const first = await getReviews(slug);
  const { reviewCount: count, overallScore, foodScore, restaurantScore } = restaurant;
  const word = scoreWord(overallScore, count);

  return (
    <PostedProvider slug={slug}>
      <nav className="top">
        <Link className="back" href="/">
          All restaurants
        </Link>
      </nav>
      <Scene slug={slug} coverUrl={restaurant.coverUrl} />
      <main className="restaurant-page">
        <div className="side">
          <div className="restaurant">
            <h1>{restaurant.name}</h1>
            {overallScore !== null && foodScore !== null && restaurantScore !== null ? (
              <section className="scores" aria-label="Scores">
                <div className="overall">
                  <span className="overall-number" data-testid="overall">
                    {overallScore.toFixed(1)}
                  </span>
                  <div>
                    <p className="overall-word">
                      <span data-testid="word">{word ?? 'Overall'}</span>
                      <span className="visually-hidden"> overall, out of 5</span>
                    </p>
                    <p className="overall-count" data-testid="count">
                      {count === 1 ? '1 review' : `${count.toLocaleString('en-IN')} reviews`}
                    </p>
                  </div>
                </div>
                <dl className="split">
                  <Score label="Food" value={foodScore} />
                  <Score label="Restaurant" value={restaurantScore} />
                </dl>
              </section>
            ) : (
              <section className="empty">
                <h2>No reviews yet. Be the first.</h2>
                <p>Scores appear after the first review.</p>
              </section>
            )}
          </div>
          <div className="cta">
            <Link className="button" href={`/restaurant/${slug}/review`}>
              Write a review
            </Link>
          </div>
        </div>
        {count > 0 && (
          <section className="reviews">
            <h2>Reviews</h2>
            <ReviewList key={first.reviews[0]?.id} slug={slug} first={first} />
          </section>
        )}
      </main>
      <footer className="site-footer">
        <Link href="/privacy">Privacy and contact</Link>
      </footer>
    </PostedProvider>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span className="track" aria-hidden="true">
          <span style={{ width: `${(value / 5) * 100}%` }} />
        </span>
        <strong data-testid={label.toLowerCase()}>{value.toFixed(1)}</strong>
      </dd>
    </div>
  );
}
