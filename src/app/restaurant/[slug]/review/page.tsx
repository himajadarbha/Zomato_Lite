import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ReviewForm } from '@/components/ReviewForm';
import { getRestaurant } from '@/lib/queries';

export const revalidate = 60;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };

const load = cache(getRestaurant);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const restaurant = await load((await params).slug);
  return { title: restaurant ? `Review ${restaurant.name}` : 'Page not found' };
}

export default async function ReviewPage({ params }: Props) {
  const { slug } = await params;
  const restaurant = await load(slug);
  if (!restaurant) notFound();

  return (
    <main className="narrow">
      <ReviewForm slug={slug} restaurantName={restaurant.name} cuisines={restaurant.cuisines} areas={restaurant.areas} />
    </main>
  );
}
