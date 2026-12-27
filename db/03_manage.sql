-- Everyday tasks for the restaurant manager, until there is a manager login.
-- Run ONE block at a time in Neon's SQL Editor. Changes show on the page within about a minute.

-- See reviews waiting for a check
select v.id, r.name as restaurant, v.created_at, v.reviewer_name, v.body, v.food_rating, v.restaurant_rating
from reviews v join restaurants r on r.id = v.restaurant_id
where v.status = 'held' order by v.created_at;

-- Publish a held review (paste its id)
update reviews set status = 'published', moderated_at = now()
where id = 'PASTE_REVIEW_ID' and status = 'held';

-- Hide a review for abuse, spam or private information. Never because of a low score.
-- Hidden reviews and their reasons must be kept for at least 180 days, so do not delete them.
update reviews set status = 'hidden', moderation_reason = 'WRITE_THE_REASON', moderated_at = now()
where id = 'PASTE_REVIEW_ID';

-- Add a restaurant. Its slug is the last part of its web address: small letters and hyphens only.
-- Then give it at least one cuisine and one area with the next block, or nobody can review it.
insert into restaurants (slug, name) values ('NEW-SLUG', 'NEW NAME');

-- Add a dropdown option to one restaurant (kind is cuisine or area)
insert into dropdown_options (restaurant_id, kind, label, sort_order)
select id, 'cuisine', 'NEW_OPTION', 6 from restaurants where slug = 'bangalore-bistro';

-- Remove an option from one restaurant's form. Past reviews keep showing it.
update dropdown_options set active = false
where kind = 'area' and label = 'OPTION_NAME'
  and restaurant_id = (select id from restaurants where slug = 'bangalore-bistro');

-- Clear test reviews before launch. This cannot be undone.
-- delete from reviews; delete from events;
