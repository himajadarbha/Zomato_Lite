// Checks the PRD's acceptance criteria in a real browser against a local database.
// These tests CLEAR the reviews table, so they refuse to run against anything but localhost.
import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { Pool } from 'pg';

const adminUrl = process.env.TEST_ADMIN_URL ?? '';
if (!['localhost', '127.0.0.1'].includes(adminUrl ? new URL(adminUrl).hostname : '')) {
  throw new Error('Set TEST_ADMIN_URL to a local test database.');
}
const pool = new Pool({ connectionString: adminUrl });
const origin = 'http://localhost:3100';
const home = '/restaurant/bangalore-bistro';
const api = '/api/restaurants/bangalore-bistro/reviews';

let cuisineId = 0;
let areaId = 0;

test.beforeEach(async ({ request }) => {
  await pool.query('truncate reviews, events');
  await pool.query('update dropdown_options set active = true');
  const { rows } = await pool.query("select o.id, o.kind from dropdown_options o join restaurants r on r.id = o.restaurant_id where r.slug = 'bangalore-bistro' order by o.kind, o.sort_order");
  cuisineId = rows.find((r) => r.kind === 'cuisine').id;
  areaId = rows.find((r) => r.kind === 'area').id;
  // Publish and clear one review so the cached page matches the empty table.
  await post(request, {}, '10.9.9.9');
  await pool.query('truncate reviews, events');
});
test.afterAll(() => pool.end());

function post(request: APIRequestContext, data: object = {}, ip = '10.0.0.1', headers: Record<string, string> = {}) {
  return request.post(api, {
    data: { cuisineId, areaId, foodRating: 5, restaurantRating: 3, submissionKey: randomUUID(), ...data },
    headers: { origin, 'x-forwarded-for': ip, cookie: '', ...headers },
  });
}

async function seed(count: number, food = 4, restaurant = 4) {
  await pool.query(
    `insert into reviews (restaurant_id, cuisine_id, area_id, food_rating, restaurant_rating, body,
                          submission_key, device_hash, network_hash, created_at)
     select r.id, $2, $3, $4, $5, 'Seeded ' || n, gen_random_uuid(), 'd' || n, 'n' || n, now() - n * interval '1 day'
     from restaurants r, generate_series(1, $1::int) n where r.slug = 'bangalore-bistro'`,
    [count, cuisineId, areaId, food, restaurant],
  );
}

async function fill(page: Page, food = 'Food, 5 of 5, Excellent', restaurant = 'Restaurant, 3 of 5, Good') {
  await page.goto(`${home}/review`);
  await page.getByLabel('Cuisine you ate').selectOption('Italian');
  await page.getByLabel('Area you visited').selectOption('Whitefield');
  await page.getByRole('radio', { name: food }).check();
  await page.getByRole('radio', { name: restaurant }).check();
}
const submit = (page: Page) => page.getByRole('button', { name: 'Submit review' });

test('submit needs a cuisine, an area and both ratings', async ({ page }) => {
  await page.goto(`${home}/review`);
  await expect(page.getByLabel('Cuisine you ate').locator('option:checked')).toHaveText('Select');
  await expect(submit(page)).toBeDisabled();
  await page.getByLabel('Cuisine you ate').selectOption('Italian');
  await page.getByLabel('Area you visited').selectOption('Whitefield');
  await page.getByRole('radio', { name: 'Food, 5 of 5, Excellent' }).check();
  await expect(submit(page)).toBeDisabled();
  await expect(page.getByText('Still needed: a restaurant rating.')).toBeVisible();
  await page.getByRole('radio', { name: 'Restaurant, 3 of 5, Good' }).check();
  await expect(submit(page)).toBeEnabled();
});

test('choices and ratings can be changed, and stars show their meaning', async ({ page }) => {
  await fill(page);
  await expect(page.getByText('Excellent', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Food, 2 of 5, Average' }).check();
  await expect(page.getByText('Average', { exact: true })).toBeVisible();
  await page.getByLabel('Cuisine you ate').selectOption('Chinese');
  await submit(page).click();
  await expect(page.getByText('Chinese, Whitefield')).toBeVisible();
  await expect(page.getByTestId('food')).toHaveText('2.0');
});

test('first review: empty state, then live on top with correct scores and no refresh', async ({ page }) => {
  await page.goto(home);
  await expect(page.getByRole('heading', { name: 'No reviews yet. Be the first.' })).toBeVisible();
  await expect(page.getByTestId('overall')).toHaveCount(0);
  await expect(page.getByText('0.0')).toHaveCount(0);

  await page.getByRole('link', { name: 'Write a review' }).click();
  await fill(page);
  await submit(page).click();
  await expect(page.getByText('Thanks, your review is live.')).toBeVisible();
  await expect(page.getByTestId('food')).toHaveText('5.0');
  await expect(page.getByTestId('restaurant')).toHaveText('3.0');
  await expect(page.getByTestId('overall')).toHaveText('4.0');
  await expect(page.getByTestId('count')).toHaveText('1 review');
  const top = page.locator('.reviews li').first();
  await expect(top).toContainText('Guest');
  await expect(top).toContainText('Italian, Whitefield');

  await page.reload();
  await expect(page.getByText('Thanks, your review is live.')).toHaveCount(0);
});

test('a new review goes above older ones', async ({ page, request }) => {
  await seed(3);
  await post(request, { body: 'Newest' }, '10.0.0.7');
  await page.goto(home);
  await expect(page.locator('.reviews li').first()).toContainText('Newest');
  await expect(page.locator('.reviews li')).toHaveCount(4);
});

test('blank text is saved as empty and extra spaces are trimmed', async ({ request }) => {
  await post(request, { body: '  \n ', name: '   ' }, '10.0.0.1');
  await post(request, { body: '  Lovely  ', name: '  Asha ' }, '10.0.0.2');
  const { rows } = await pool.query('select body, reviewer_name from reviews order by created_at');
  expect(rows).toEqual([{ body: null, reviewer_name: null }, { body: 'Lovely', reviewer_name: 'Asha' }]);
});

test('the comment stops at 500 characters with a live count', async ({ page, request }) => {
  await page.goto(`${home}/review`);
  const box = page.getByLabel('Your review (optional)');
  await box.fill('a'.repeat(499));
  await box.press('End');
  await box.pressSequentially('bcd');
  await expect(page.getByText('500/500')).toBeVisible();
  expect((await post(request, { body: 'a'.repeat(501) })).status()).toBe(400);
});

test('bad input is refused with a message for each field', async ({ request }) => {
  const response = await post(request, { cuisineId: 'x', areaId: null, foodRating: 6, restaurantRating: 2.5 });
  expect(response.status()).toBe(400);
  expect(Object.keys((await response.json()).fields).sort()).toEqual(['areaId', 'cuisineId', 'foodRating', 'restaurantRating']);
  // An area's id sent as the cuisine
  expect((await post(request, { cuisineId: areaId })).status()).toBe(400);
  expect((await post(request, {}, '10.0.0.1', { origin: 'https://elsewhere.example' })).status()).toBe(403);
});

test('held and hidden reviews stay out of the list, count and scores', async ({ page, request }) => {
  await post(request, { foodRating: 4, restaurantRating: 4, body: 'Visible one' }, '10.0.0.1');
  const held = await post(request, { foodRating: 1, restaurantRating: 1, body: 'See www.spam.com' }, '10.0.0.2');
  expect(held.status()).toBe(201);
  expect((await held.json()).status).toBe('held');
  await seed(1, 1, 1);
  await pool.query("update reviews set status = 'hidden', moderation_reason = 'spam' where body = 'Seeded 1'");
  await post(request, { foodRating: 4, restaurantRating: 4 }, '10.0.0.3');
  await page.goto(home);
  await expect(page.getByTestId('count')).toHaveText('2 reviews');
  await expect(page.getByTestId('overall')).toHaveText('4.0');
  await expect(page.getByText('spam.com')).toHaveCount(0);
  await expect(page.getByText('Seeded 1')).toHaveCount(0);
});

test('abusive words are held but innocent words are not', async ({ request }) => {
  const status = async (body: string, ip: string) => (await (await post(request, { body }, ip)).json()).status;
  expect(await status('This is SHIT.', '10.1.0.1')).toBe('held');
  expect(await status('chutiya service', '10.1.0.2')).toBe('held');
  expect(await status('A classic. Good.Really good, 4.5 stars, shiitake was great', '10.1.0.3')).toBe('published');
});

test('a held review shows the check message', async ({ page }) => {
  await fill(page);
  await page.getByLabel('Your review (optional)').fill('Visit https://example.com');
  await submit(page).click();
  await expect(page.getByRole('heading', { name: /check your review before it goes live/ })).toBeVisible();
});

test('double submit and simultaneous retries create one review', async ({ page, request }) => {
  await fill(page);
  await submit(page).dblclick();
  await expect(page.getByText('Thanks, your review is live.')).toBeVisible();
  expect((await pool.query('select 1 from reviews')).rowCount).toBe(1);

  const submissionKey = randomUUID();
  const statuses = await Promise.all(
    Array.from({ length: 6 }, (_, i) => post(request, { submissionKey }, `10.2.0.${i}`).then((r) => r.status())),
  );
  expect(statuses.sort()).toEqual([200, 200, 200, 200, 200, 201]);
  expect((await pool.query('select 1 from reviews')).rowCount).toBe(2);
});

test('one review per device in 24 hours, even when sent at the same moment', async ({ page, request }) => {
  const cookie = `bistro_device=${randomUUID()}`;
  const statuses = await Promise.all(
    Array.from({ length: 5 }, (_, i) => post(request, {}, `10.3.0.${i}`, { cookie }).then((r) => r.status())),
  );
  expect(statuses.sort()).toEqual([201, 409, 409, 409, 409]);
  await pool.query("update reviews set created_at = now() - interval '25 hours'");
  expect((await post(request, {}, '10.3.0.9', { cookie })).status()).toBe(201);

  await fill(page);
  await submit(page).click();
  await expect(page.getByText('Thanks, your review is live.')).toBeVisible();
  await fill(page);
  await submit(page).click();
  await expect(page.getByRole('heading', { name: 'You’ve already reviewed today.' })).toBeVisible();
});

test('a network is limited to 20 reviews an hour', async ({ request }) => {
  const statuses = await Promise.all(Array.from({ length: 22 }, () => post(request, {}, '10.4.0.1').then((r) => r.status())));
  expect(statuses.filter((s) => s === 201)).toHaveLength(20);
  expect(statuses.filter((s) => s === 429)).toHaveLength(2);
  expect((await post(request, {}, '10.4.0.2')).status()).toBe(201);
});

test('a failed submit keeps everything, and trying again works', async ({ page }) => {
  await fill(page);
  await page.getByLabel('Your review (optional)').fill('Keep me');
  await page.route(`**${api}`, (route) => route.abort());
  await submit(page).click();
  await expect(page.getByText('That didn’t send. Your review is still here, so please try again.')).toBeVisible();
  await expect(page.getByLabel('Your review (optional)')).toHaveValue('Keep me');
  await expect(page.getByLabel('Cuisine you ate').locator('option:checked')).toHaveText('Italian');
  await expect(page.getByRole('radio', { name: 'Food, 5 of 5, Excellent' })).toBeChecked();
  await page.unroute(`**${api}`);
  await submit(page).click();
  await expect(page.getByText('Thanks, your review is live.')).toBeVisible();
});

test('the score word appears from the fifth review', async ({ page, request }) => {
  await seed(3);
  await post(request, { foodRating: 4, restaurantRating: 4 }, '10.5.0.1');
  await page.goto(home);
  await expect(page.getByTestId('word')).toHaveText('Overall');
  await post(request, { foodRating: 4, restaurantRating: 4 }, '10.5.0.2');
  await page.goto(home);
  await expect(page.getByTestId('word')).toHaveText('Very good');
});

test('code typed in a review shows as plain text', async ({ page, request }) => {
  await post(request, { body: '<img src=x onerror=alert(1)><b>hi</b>', name: '<script>1</script>' });
  page.on('dialog', () => expect(true, 'script ran').toBe(false));
  await page.goto(home);
  await expect(page.getByText('<img src=x onerror=alert(1)><b>hi</b>')).toBeVisible();
  await expect(page.getByText('<script>1</script>')).toBeVisible();
});

test('a removed option leaves the form but stays on past reviews', async ({ page, request }) => {
  await post(request, {}, '10.6.0.1');
  await pool.query('update dropdown_options set active = false where id = $1', [cuisineId]);
  expect((await post(request, {}, '10.6.0.2')).status()).toBe(400);
  const { cuisines } = await (await request.get('/api/restaurants/bangalore-bistro')).json();
  expect(cuisines.map((c: { id: number }) => c.id)).not.toContain(cuisineId);
  await page.goto(home);
  await expect(page.getByText('North Indian, Indiranagar')).toBeVisible();
});

test('reviews load 10 at a time with none missed or repeated', async ({ page, request }) => {
  await seed(22);
  await post(request, { body: 'Seeded 0' }, '10.7.0.1');
  await page.goto(home);
  await expect(page.locator('.reviews li')).toHaveCount(10);
  const more = page.getByRole('button', { name: 'Load more reviews' });
  await more.click();
  await expect(page.locator('.reviews li')).toHaveCount(20);
  await more.click();
  await expect(page.locator('.reviews li')).toHaveCount(23);
  await expect(more).toHaveCount(0);
  const bodies = await page.locator('.review-body').allTextContents();
  expect(bodies).toEqual(Array.from({ length: 23 }, (_, i) => `Seeded ${i}`));
  expect((await request.get(`${api}?cursor=nonsense`)).status()).toBe(400);
});

test('the form works by keyboard', async ({ page }) => {
  await page.goto(`${home}/review`);
  await page.getByLabel('Cuisine you ate').focus();
  await page.keyboard.press('I');
  await page.keyboard.press('Tab');
  await page.keyboard.press('W');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Food, 4 of 5, Very good' })).toBeChecked();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(submit(page)).toBeEnabled();
});

test('dates show in India time', async ({ page, request }) => {
  await post(request, { body: 'Late night' });
  await pool.query("update reviews set created_at = '2026-06-30T20:00:00Z'");
  await post(request, {}, '10.8.0.2');
  await page.goto(home);
  await expect(page.locator('.review', { hasText: 'Late night' }).locator('time')).toHaveText('1 Jul 2026');
});

test('QR tags and usage counts are recorded', async ({ page }) => {
  await page.goto('/?src=table');
  await page.getByRole('link', { name: 'Bangalore Bistro' }).click();
  await page.getByRole('link', { name: 'Write a review' }).click();
  await page.getByLabel('Cuisine you ate').selectOption('Italian');
  await page.getByLabel('Area you visited').selectOption('Whitefield');
  await page.getByRole('radio', { name: 'Food, 5 of 5, Excellent' }).check();
  await page.getByRole('radio', { name: 'Restaurant, 3 of 5, Good' }).check();
  await submit(page).click();
  await expect(page.getByText('Thanks, your review is live.')).toBeVisible();
  await expect(async () => {
    const { rows } = await pool.query("select distinct name from events where source = 'table' order by 1");
    expect(rows.map((r) => r.name)).toEqual(['restaurant_viewed', 'review_form_opened', 'review_submitted']);
  }).toPass();
  expect((await pool.query('select source from reviews')).rows[0].source).toBe('table');
});

test('the first page lists four restaurants, best rated first, with the latest review', async ({ page, request }) => {
  await seed(2, 4, 4);
  await post(request, { foodRating: 5, restaurantRating: 4, body: 'Loved it', name: 'Asha' }, '10.10.0.1');
  await post(request, { foodRating: 5, restaurantRating: 4 }, '10.10.0.2'); // newer, but has no words
  await page.goto('/');
  await expect(page.locator('.place h2')).toHaveText([
    'Bangalore Bistro', 'Ludhiana Bites', 'North Indian Dhaba', 'South Ruchulu',
  ]);
  const bistro = page.locator('.place').first();
  await expect(bistro).toContainText('4.3');
  await expect(bistro).toContainText('4 reviews');
  await expect(bistro.locator('.place-latest')).toHaveText('Loved itAsha');
  await expect(page.locator('.place').nth(1)).toContainText('No reviews yet. Be the first.');
});

test('restaurants can be filtered by cuisine and area', async ({ page }) => {
  await page.goto('/');
  const names = page.locator('.place h2');
  await page.getByLabel('Cuisine').selectOption('Andhra');
  await expect(names).toHaveText(['South Ruchulu']);
  await page.getByLabel('Area').selectOption('Whitefield');
  await expect(page.getByText('No restaurant here serves that cuisine in that area.')).toBeVisible();
  await page.getByRole('button', { name: 'Show all restaurants' }).click();
  await expect(names).toHaveCount(4);
  await page.getByLabel('Area').selectOption('Koramangala');
  await expect(names).toHaveText(['Bangalore Bistro', 'Ludhiana Bites']);
});

test('browse, open a restaurant, review it, and see it on the first page', async ({ page }) => {
  for (const [name, cuisine, area] of [
    ['South Ruchulu', 'Andhra', 'Jayanagar'],
    ['Ludhiana Bites', 'Punjabi', 'HSR Layout'], // the same diner can review a second restaurant that day
  ]) {
    await page.goto('/');
    await page.locator('.place', { hasText: name }).click({ position: { x: 20, y: 20 } });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    await page.getByRole('link', { name: 'Write a review' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Review ${name}`);
    await page.getByLabel('Cuisine you ate').selectOption(cuisine);
    await page.getByLabel('Area you visited').selectOption(area);
    await page.getByRole('radio', { name: 'Food, 5 of 5, Excellent' }).check();
    await page.getByRole('radio', { name: 'Restaurant, 4 of 5, Very good' }).check();
    await page.getByLabel('Your review (optional)').fill(`Went to ${name}`);
    await submit(page).click();
    await expect(page.getByText('Thanks, your review is live.')).toBeVisible();
    await page.getByRole('link', { name: 'All restaurants' }).click();
    await expect(page.locator('.place', { hasText: `Went to ${name}` })).toContainText('4.5');
  }
  const { rows } = await pool.query('select count(*)::int n, count(distinct restaurant_id)::int r from reviews');
  expect(rows[0]).toEqual({ n: 2, r: 2 });
});

test("one restaurant's options are refused by another", async ({ request }) => {
  const response = await request.post('/api/restaurants/south-ruchulu/reviews', {
    data: { cuisineId, areaId, foodRating: 5, restaurantRating: 5, submissionKey: randomUUID() },
    headers: { origin, 'x-forwarded-for': '10.11.0.1', cookie: '' },
  });
  expect(response.status()).toBe(400);
});

test('layout: no sideways scrolling, and tap targets of at least 44 px @screen', async ({ page, request }, info) => {
  await seed(11, 5, 4);
  await post(request, { body: 'Loved the dosa. '.repeat(12), name: 'A'.repeat(40) }, '10.0.1.1');
  for (const path of ['/', home, `${home}/review`, '/privacy']) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
    for (const target of await page.locator('a.button, button, select, input:not([type=radio]), .rating-stars label, .back, .site-footer a').all()) {
      const box = await target.boundingBox();
      expect(box!.height, `${path} ${await target.textContent()}`).toBeGreaterThanOrEqual(44);
    }
    await page.screenshot({ path: `test-results/${info.project.name}${(path === '/' ? '_home' : path.replaceAll('/', '_'))}.png`, fullPage: true });
  }
});
