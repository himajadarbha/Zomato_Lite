-- Creates the tables and starting data. Paste into Neon's SQL Editor and run.
-- Safe to run more than once: it never removes or overwrites anything.

create table if not exists restaurants (
  id          serial primary key,
  slug        text unique not null,
  name        text not null,
  cover_url   text,
  created_at  timestamptz not null default now()
);

-- Choices shown in the cuisine and area dropdowns
create table if not exists dropdown_options (
  id             serial primary key,
  restaurant_id  int not null references restaurants(id),
  kind           text not null check (kind in ('cuisine', 'area')),
  label          text not null,
  sort_order     int not null default 0,
  active         boolean not null default true,
  unique (restaurant_id, kind, label)
);

create table if not exists reviews (
  id                 uuid primary key default gen_random_uuid(),
  restaurant_id      int not null references restaurants(id),
  cuisine_id         int not null references dropdown_options(id),
  area_id            int not null references dropdown_options(id),
  food_rating        smallint not null check (food_rating between 1 and 5),
  restaurant_rating  smallint not null check (restaurant_rating between 1 and 5),
  body               varchar(500),
  reviewer_name      varchar(40),
  status             text not null default 'published'
                     check (status in ('published', 'held', 'hidden')),
  moderation_reason  text,
  moderated_at       timestamptz,
  source             text,
  submission_key     uuid unique not null,
  device_hash        text not null,
  network_hash       text not null,
  created_at         timestamptz not null default now(),
  check (status <> 'hidden' or moderation_reason is not null)
);

create index if not exists reviews_list on reviews (restaurant_id, status, created_at desc, id desc);
create index if not exists reviews_device on reviews (device_hash, created_at desc);
create index if not exists reviews_network on reviews (network_hash, created_at desc);

-- Usage counts for the PRD's metrics. Holds no comments, names or identifiers.
create table if not exists events (
  id             bigint generated always as identity primary key,
  restaurant_id  int not null references restaurants(id),
  name           text not null,
  source         text,
  props          jsonb not null default '{}',
  created_at     timestamptz not null default now()
);
create index if not exists events_name on events (restaurant_id, name, created_at desc);

insert into restaurants (slug, name) values
  ('bangalore-bistro', 'Bangalore Bistro'),
  ('ludhiana-bites', 'Ludhiana Bites'),
  ('north-indian-dhaba', 'North Indian Dhaba'),
  ('south-ruchulu', 'South Ruchulu')
on conflict (slug) do nothing;

-- Placeholder cuisines and areas for each restaurant: change these with db/03_manage.sql
insert into dropdown_options (restaurant_id, kind, label, sort_order)
select r.id, o.kind, o.label, o.sort_order
from (values
  ('bangalore-bistro', 'cuisine', 'North Indian', 1),
  ('bangalore-bistro', 'cuisine', 'South Indian', 2),
  ('bangalore-bistro', 'cuisine', 'Continental', 3),
  ('bangalore-bistro', 'cuisine', 'Chinese', 4),
  ('bangalore-bistro', 'cuisine', 'Italian', 5),
  ('bangalore-bistro', 'area', 'Indiranagar', 1),
  ('bangalore-bistro', 'area', 'Koramangala', 2),
  ('bangalore-bistro', 'area', 'Whitefield', 3),
  ('bangalore-bistro', 'area', 'HSR Layout', 4),
  ('bangalore-bistro', 'area', 'Jayanagar', 5),
  ('ludhiana-bites', 'cuisine', 'Punjabi', 1),
  ('ludhiana-bites', 'cuisine', 'Street food', 2),
  ('ludhiana-bites', 'area', 'Koramangala', 1),
  ('ludhiana-bites', 'area', 'HSR Layout', 2),
  ('north-indian-dhaba', 'cuisine', 'North Indian', 1),
  ('north-indian-dhaba', 'cuisine', 'Tandoori', 2),
  ('north-indian-dhaba', 'area', 'Whitefield', 1),
  ('north-indian-dhaba', 'area', 'Indiranagar', 2),
  ('south-ruchulu', 'cuisine', 'Andhra', 1),
  ('south-ruchulu', 'cuisine', 'South Indian', 2),
  ('south-ruchulu', 'area', 'Jayanagar', 1),
  ('south-ruchulu', 'area', 'Indiranagar', 2)
) as o(slug, kind, label, sort_order)
join restaurants r on r.slug = o.slug
on conflict (restaurant_id, kind, label) do nothing;
