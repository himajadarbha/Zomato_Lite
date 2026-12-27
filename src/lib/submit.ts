import 'server-only';
import type { PoolClient } from 'pg';
import { db } from './db';
import { needsCheck } from './moderation';
import { REVIEW_COLUMNS, REVIEW_JOINS, toReview } from './queries';
import { BODY_MAX, NAME_MAX, type FieldErrors, type SubmitResult } from './shared';

const NETWORK_LIMIT = 20;
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

type Input = {
  cuisineId: number;
  areaId: number;
  foodRating: number;
  restaurantRating: number;
  body: string | null;
  name: string | null;
  submissionKey: string;
};

type Context = { slug: string; deviceHash: string; networkHash: string; source: string | null };

export type Outcome =
  | { kind: 'created' | 'repeat'; result: SubmitResult }
  | { kind: 'invalid'; errors: FieldErrors }
  | { kind: 'not_found' | 'device_limit' | 'network_limit' };

const isId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) < 2 ** 31;
const isRating = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 5;

function cleanText(value: unknown, multiline: boolean): string | null {
  if (typeof value !== 'string') return null;
  // Postgres cannot store null characters, and other control characters are never typed on purpose.
  let text = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ');
  if (!multiline) text = text.replace(/\s+/g, ' ');
  return text.trim() || null;
}

export function validate(data: Record<string, unknown>): { input: Input } | { errors: FieldErrors } {
  const errors: FieldErrors = {};
  if (!isId(data.cuisineId)) errors.cuisineId = 'Choose a cuisine from the list.';
  if (!isId(data.areaId)) errors.areaId = 'Choose an area from the list.';
  if (!isRating(data.foodRating)) errors.foodRating = 'Rate the food from 1 to 5 stars.';
  if (!isRating(data.restaurantRating)) errors.restaurantRating = 'Rate the restaurant from 1 to 5 stars.';
  if (typeof data.submissionKey !== 'string' || !UUID.test(data.submissionKey))
    errors.submissionKey = 'Reload the page and try again.';

  const body = cleanText(data.body, true);
  const name = cleanText(data.name, false);
  if (body && body.length > BODY_MAX) errors.body = `Keep your review to ${BODY_MAX} characters.`;
  if (name && name.length > NAME_MAX) errors.name = `Keep your name to ${NAME_MAX} characters.`;

  if (Object.keys(errors).length) return { errors };
  return { input: { ...(data as unknown as Input), body, name } };
}

async function findByKey(client: PoolClient, key: string): Promise<SubmitResult | null> {
  const { rows } = await client.query(
    `select ${REVIEW_COLUMNS} from reviews r ${REVIEW_JOINS} where r.submission_key = $1`,
    [key],
  );
  if (!rows[0]) return null;
  return { status: rows[0].status === 'published' ? 'published' : 'held', review: toReview(rows[0]) };
}

export async function submitReview(input: Input, context: Context): Promise<Outcome> {
  const client = await db().connect();
  let broken: Error | undefined;
  try {
    await client.query('begin');
    const outcome = await insertReview(client, input, context);
    await client.query(outcome.kind === 'created' ? 'commit' : 'rollback');
    return outcome;
  } catch (error) {
    try {
      await client.query('rollback');
    } catch (rollbackError) {
      broken = rollbackError as Error;
    }
    // The same form arrived twice at the same moment and the other copy was saved first.
    if (!broken && (error as { code?: string }).code === '23505') {
      const existing = await findByKey(client, input.submissionKey);
      if (existing) return { kind: 'repeat', result: existing };
    }
    throw error;
  } finally {
    client.release(broken);
  }
}

async function insertReview(client: PoolClient, input: Input, context: Context): Promise<Outcome> {
  const { rows: options } = await client.query(
    `select r.id as restaurant_id,
            exists (select 1 from dropdown_options
                    where id = $2 and restaurant_id = r.id and kind = 'cuisine' and active) as cuisine_ok,
            exists (select 1 from dropdown_options
                    where id = $3 and restaurant_id = r.id and kind = 'area' and active) as area_ok
     from restaurants r where r.slug = $1`,
    [context.slug, input.cuisineId, input.areaId],
  );
  if (!options[0]) return { kind: 'not_found' };
  const { restaurant_id: restaurantId, cuisine_ok, area_ok } = options[0];

  // Waiting here makes simultaneous requests take turns, so two cannot both pass the limits.
  await client.query('select pg_advisory_xact_lock(hashtextextended($1, 1))', [context.deviceHash]);
  await client.query('select pg_advisory_xact_lock(hashtextextended($1, 2))', [context.networkHash]);

  const existing = await findByKey(client, input.submissionKey);
  if (existing) return { kind: 'repeat', result: existing };

  if (!cuisine_ok || !area_ok) {
    return {
      kind: 'invalid',
      errors: {
        ...(!cuisine_ok && { cuisineId: 'That cuisine is no longer listed. Choose another.' }),
        ...(!area_ok && { areaId: 'That area is no longer listed. Choose another.' }),
      },
    };
  }

  const { rows: limits } = await client.query(
    `select exists (select 1 from reviews
                    where device_hash = $1 and restaurant_id = $3
                      and created_at > clock_timestamp() - interval '24 hours') as device_used,
            (select count(*) from reviews
             where network_hash = $2 and created_at > clock_timestamp() - interval '1 hour')::int as network_count`,
    [context.deviceHash, context.networkHash, restaurantId],
  );
  if (limits[0].device_used) return { kind: 'device_limit' };
  if (limits[0].network_count >= NETWORK_LIMIT) return { kind: 'network_limit' };

  const status = needsCheck(input.body, input.name) ? 'held' : 'published';
  const { rows } = await client.query(
    `with r as (
       insert into reviews (restaurant_id, cuisine_id, area_id, food_rating, restaurant_rating, body,
                            reviewer_name, status, source, submission_key, device_hash, network_hash, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, clock_timestamp())
       returning *
     )
     select ${REVIEW_COLUMNS} from r ${REVIEW_JOINS}`,
    [
      restaurantId, input.cuisineId, input.areaId, input.foodRating, input.restaurantRating, input.body,
      input.name, status, context.source, input.submissionKey, context.deviceHash, context.networkHash,
    ],
  );
  return { kind: 'created', result: { status, review: toReview(rows[0]) } };
}
