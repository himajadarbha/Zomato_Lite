import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ReviewForm } from '@/components/ReviewForm';
import { getRestaurant } from '@/lib/queries';

export const revalidate = 60;
export const generateStaticParams = () => [];
export const metadata: Metadata = { title: 'Write a review' };

export default async function ReviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const restaurant = await getRestaurant(slug);
  if (!restaurant) notFound();

  return (
    <main className="narrow">
      <ReviewForm slug={slug} restaurantName={restaurant.name} cuisines={restaurant.cuisines} areas={restaurant.areas} />
    </main>
  );
}
