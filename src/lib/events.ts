import 'server-only';
import { db } from './db';
import { logError } from './request';

/** Counts usage. A failure here is logged and never affects the diner. */
export async function recordEvent(
  slug: string,
  name: string,
  source: string | null,
  props: Record<string, string | number | boolean> = {},
) {
  try {
    await db().query(
      `insert into events (restaurant_id, name, source, props)
       select id, $2, $3, $4 from restaurants where slug = $1`,
      [slug, name, source, JSON.stringify(props)],
    );
  } catch (error) {
    logError('event_not_recorded', error);
  }
}
