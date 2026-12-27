-- Recommended before launch: a limited database user for the live app.
-- It can read, and add reviews, but cannot change or delete anything.
--
-- 1. Replace CHOOSE_A_LONG_PASSWORD below in Neon's SQL Editor. Do not save it in this file.
-- 2. Run this once, after 01_setup.sql.
-- 3. In DATABASE_URL, use bistro_app and that password in place of the owner's.

create role bistro_app login password 'CHOOSE_A_LONG_PASSWORD';

grant usage on schema public to bistro_app;
grant select on restaurants, dropdown_options, reviews to bistro_app;
grant insert on reviews, events to bistro_app;
