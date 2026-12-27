import 'server-only';
import { db } from './db';
import { PAGE_SIZE, type Option, type Restaurant, type RestaurantSummary, type Review, type ReviewPage } from './shared';

export async function getRestaurant(slug: string): Promise<Restaurant | null> {
  const found = await db().query('select id, slug, name, cover_url from restaurants where slug = $1', [slug]);
  const row = found.rows[0];
  if (!row) return null;

  const [options, scores] = await Promise.all([
    db().query(
      `select id, kind, label from dropdown_options
       where restaurant_id = $1 and active order by sort_order, label`,
      [row.id],
    ),
    db().query(
      `select count(*)::int                                          as review_count,
              round(avg(food_rating), 1)::float                      as food_score,
              round(avg(restaurant_rating), 1)::float                as restaurant_score,
              round(avg((food_rating + restaurant_rating) / 2.0), 1)::float as overall_score
       from reviews where restaurant_id = $1 and status = 'published'`,
      [row.id],
    ),
  ]);

  const pick = (kind: string): Option[] =>
    options.rows.filter((o) => o.kind === kind).map((o) => ({ id: o.id, label: o.label }));
  const s = scores.rows[0];

  return {
    slug: row.slug,
    name: row.name,
    coverUrl: row.cover_url,
    cuisines: pick('cuisine'),
    areas: pick('area'),
    reviewCount: s.review_count,
    overallScore: s.overall_score,
    foodScore: s.food_score,
    restaurantScore: s.restaurant_score,
  };
}

/** Every restaurant with its scores and latest written review. Best rated first, unrated last. */
export async function listRestaurants(): Promise<RestaurantSummary[]> {
  const { rows } = await db().query(
    `select r.slug, r.name, r.cover_url, o.cuisines, o.areas, s.*, l.reviewer_name, l.body
     from restaurants r
     cross join lateral (
       select coalesce(array_agg(label order by sort_order, label) filter (where kind = 'cuisine'), '{}') as cuisines,
              coalesce(array_agg(label order by sort_order, label) filter (where kind = 'area'), '{}')    as areas
       from dropdown_options where restaurant_id = r.id and active
     ) o
     cross join lateral (
       select count(*)::int                                                 as review_count,
              round(avg(food_rating), 1)::float                             as food_score,
              round(avg(restaurant_rating), 1)::float                       as restaurant_score,
              round(avg((food_rating + restaurant_rating) / 2.0), 1)::float as overall_score
       from reviews where restaurant_id = r.id and status = 'published'
     ) s
     left join lateral (
       select reviewer_name, body from reviews
       where restaurant_id = r.id and status = 'published' and body is not null
       order by created_at desc, id desc limit 1
     ) l on true
     order by s.overall_score desc nulls last, s.review_count desc, r.name`,
  );
  return rows.map((row) => ({
    slug: row.slug,
    name: row.name,
    coverUrl: row.cover_url,
    cuisines: row.cuisines,
    areas: row.areas,
    reviewCount: row.review_count,
    overallScore: row.overall_score,
    foodScore: row.food_score,
    restaurantScore: row.restaurant_score,
    latest: row.body ? { name: row.reviewer_name ?? 'Guest', body: row.body } : null,
  }));
}

export const REVIEW_COLUMNS = `
  r.id, r.reviewer_name, r.food_rating, r.restaurant_rating, r.body, r.status, r.created_at,
  c.label as cuisine, a.label as area`;
export const REVIEW_JOINS = `
  join dropdown_options c on c.id = r.cuisine_id
  join dropdown_options a on a.id = r.area_id`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toReview(row: any): Review {
  return {
    id: row.id,
    name: row.reviewer_name ?? 'Guest',
    cuisine: row.cuisine,
    area: row.area,
    foodRating: row.food_rating,
    restaurantRating: row.restaurant_rating,
    body: row.body,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

const CURSOR = /^(\d{1,20})_([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/;

export function parseCursor(value: string): { micros: string; id: string } | null {
  const match = CURSOR.exec(value);
  // Larger numbers than this are not real dates and would overflow in Postgres.
  if (!match || Number(match[1]) > 4e15) return null;
  return { micros: match[1], id: match[2] };
}

export async function getReviews(
  slug: string,
  cursor: { micros: string; id: string } | null = null,
): Promise<ReviewPage> {
  const result = await db().query(
    `select ${REVIEW_COLUMNS}, (extract(epoch from r.created_at) * 1000000)::bigint::text as micros
     from reviews r ${REVIEW_JOINS}
     join restaurants on restaurants.id = r.restaurant_id
     where restaurants.slug = $1 and r.status = 'published'
       and ($2::bigint is null or (r.created_at, r.id) <
            (timestamptz 'epoch' + $2::bigint * interval '1 microsecond', $3::uuid))
     order by r.created_at desc, r.id desc
     limit $4`,
    [slug, cursor?.micros ?? null, cursor?.id ?? null, PAGE_SIZE + 1],
  );
  const rows = result.rows.slice(0, PAGE_SIZE);
  const last = rows.at(-1);
  return {
    reviews: rows.map(toReview),
    nextCursor: result.rows.length > PAGE_SIZE && last ? `${last.micros}_${last.id}` : null,
  };
}
