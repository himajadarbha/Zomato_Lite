# Bangalore restaurant reviews

Diners browse a few Bangalore restaurants, compare their scores, and review the food and the restaurant separately, with their cuisine and area.

Built with Next.js and Postgres (Neon), for hosting on Vercel.

## Go live

### 1. Create the database

1. In [Neon](https://console.neon.tech), create a new project and choose **AWS Asia Pacific (Singapore)**. The region cannot be changed later.
2. Open **SQL Editor**, paste all of `db/01_setup.sql`, and run it. This creates the tables and the starting dropdown options.
3. Open **Connect**, keep connection pooling on, and copy the connection string. Do not share it or save it in this repository.

### 2. Put the app on Vercel

1. In [Vercel](https://vercel.com/new), import this repository.
2. Before pressing Deploy, add these under **Environment Variables**:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | The Neon connection string |
   | `HASH_SECRET` | Any long random text, such as one made by a password manager |
   | `CONTACT_EMAIL` | The address diners can write to. Shown publicly on the privacy page |

3. Press **Deploy**. Vercel gives you the live link.

After changing a variable, redeploy for it to take effect.

### 3. Before sharing the link

- Submit a test review and check that it appears.
- Clear test reviews with the last block in `db/03_manage.sql`.
- Replace the placeholder cuisines and areas, also with `db/03_manage.sql`.
- Recommended: switch the live app to a limited database user with `db/02_app_user.sql`.
- Make the QR codes point to `https://YOUR-LINK/restaurant/bangalore-bistro?src=table` and `...?src=bill`, using each restaurant's own address, so reviews can be counted by location.

If your database is not in Singapore, change `sin1` in `vercel.json` to the Vercel region nearest to it, and update "Where it is stored" in `src/app/privacy/page.tsx`.

## Running it day to day

- **Check held reviews, hide abuse, add restaurants, change dropdown options:** `db/03_manage.sql`
- **See the launch metrics:** `db/04_metrics.sql`
- **Change the cover:** put an image address in `cover_url` in the `restaurants` table. Without one, the page shows an illustration. New restaurants share Bangalore Bistro's until one is drawn in `src/components/Scene.tsx`.
- **Change the blocked words:** `src/lib/moderation.ts`

## Working on the code

Needs Node 20.9 or later and a local Postgres database.

```bash
npm install
cp .env.example .env.local   # then fill in DATABASE_URL
npm run dev
```

The tests clear the reviews table, so they only run against a database on your own computer:

```bash
npx playwright install chromium
TEST_ADMIN_URL=postgresql://postgres@localhost:5432/bistro npm test
```
