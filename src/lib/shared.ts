// Types and rules used by both the server and the browser.

export const BODY_MAX = 500;
export const NAME_MAX = 40;
export const PAGE_SIZE = 10;

export const STAR_WORDS = ['Poor', 'Average', 'Good', 'Very good', 'Excellent'] as const;

export type Option = { id: number; label: string };

export type Restaurant = {
  slug: string;
  name: string;
  coverUrl: string | null;
  cuisines: Option[];
  areas: Option[];
  reviewCount: number;
  /** Scores are null until there is a published review. */
  overallScore: number | null;
  foodScore: number | null;
  restaurantScore: number | null;
};

/** One restaurant in the list on the first page. */
export type RestaurantSummary = Pick<
  Restaurant,
  'slug' | 'name' | 'coverUrl' | 'reviewCount' | 'overallScore' | 'foodScore' | 'restaurantScore'
> & { cuisines: string[]; areas: string[]; latest: { name: string; body: string } | null };

export type Review = {
  id: string;
  name: string;
  cuisine: string;
  area: string;
  foodRating: number;
  restaurantRating: number;
  body: string | null;
  createdAt: string;
};

export type ReviewPage = { reviews: Review[]; nextCursor: string | null };

export type SubmitResult = { status: 'published' | 'held'; review: Review };

export type FieldErrors = Partial<
  Record<'cuisineId' | 'areaId' | 'foodRating' | 'restaurantRating' | 'body' | 'name' | 'submissionKey', string>
>;

/** The word beside the overall score, shown once there are 5 published reviews. */
export function scoreWord(score: number | null, count: number): string | null {
  if (score === null || count < 5) return null;
  if (score >= 4.5) return 'Excellent';
  if (score >= 3.5) return 'Very good';
  if (score >= 2.5) return 'Good';
  if (score >= 1.5) return 'Average';
  return 'Poor';
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});

export function indiaDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}
