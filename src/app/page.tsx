import { unstable_cache } from 'next/cache';
import Link from 'next/link';
import { connection } from 'next/server';
import { RestaurantList } from '@/components/RestaurantList';
import { Scene } from '@/components/Scene';
import { listRestaurants } from '@/lib/queries';

// Kept for up to 60 seconds, and refreshed at once when a review is published.
const cachedRestaurants = unstable_cache(listRestaurants, ['restaurants'], {
  revalidate: 60,
  tags: ['restaurants'],
});

export default async function HomePage() {
  await connection(); // Lets the app be built without a database.
  const restaurants = await cachedRestaurants();

  return (
    <>
      <main className="home">
        <h1>Find your next meal in Bangalore</h1>
        <p className="home-intro">See how diners rate the food and the restaurant, then add your own review.</p>
        <RestaurantList
          restaurants={restaurants}
          scenes={Object.fromEntries(
            restaurants.map((r) => [r.slug, <Scene key={r.slug} slug={r.slug} coverUrl={r.coverUrl} />]),
          )}
        />
      </main>
      <footer className="site-footer">
        <Link href="/privacy">Privacy and contact</Link>
      </footer>
    </>
  );
}
