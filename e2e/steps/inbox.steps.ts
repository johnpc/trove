import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { Given, When, Then } = createBdd();

/** Ionic keeps the previous page mounted (hidden) in the router outlet, so every
 * list assertion scopes to the page that is actually on screen. */
const visible = (page: Page) => page.locator('.ion-page:not(.ion-page-hidden)').last();
const rows = (page: Page) => visible(page).getByTestId('message-row');
const row = (page: Page, from: string) =>
  rows(page).filter({ has: page.getByTestId('row-from').getByText(from) });

Given('a visitor opens the inbox with a failing network', async ({ page }) => {
  await page.route('**/graphql', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: '{"errors":[{"message":"boom"}]}',
    }),
  );
  await page.goto('/inbox');
});

Then('the inbox shows a retry, not a blank list', async ({ page }) => {
  await expect(page.getByTestId('load-error')).toBeVisible();
  await expect(page.getByTestId('load-retry')).toBeVisible();
});

Then('a message from {string} titled {string} is listed', async ({ page }, from, subject) => {
  // Honest e2e: a REAL seeded row, read from the live backend as the signed-in owner.
  await expect(row(page, from).first()).toContainText(subject);
});

Then('the message from {string} is kept because I have emailed them', async ({ page }, from) => {
  await expect(row(page, from).first().getByTestId('row-kept-badge')).toContainText(
    'you’ve emailed them',
  );
});

Then('the sweep handle counts at least {int} read email', async ({ page }, n) => {
  // Rows that sit on screen for the dwell time become "seen"; the handle's
  // badge is the live count of what one swipe will archive.
  await expect
    .poll(async () => Number((await page.getByTestId('sweep-count').textContent()) ?? 0), {
      timeout: 20_000,
    })
    .toBeGreaterThanOrEqual(n);
});

When('I swipe the sweep handle across its track', async ({ page }) => {
  const handle = page.getByTestId('sweep-handle');
  const track = page.getByTestId('sweep-fab');
  const h = await handle.boundingBox();
  const t = await track.boundingBox();
  if (!h || !t) throw new Error('sweep handle not laid out');
  const x = h.x + h.width / 2;
  const y = h.y + h.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + t.width, y, { steps: 12 });
  await page.mouse.up();
  // The drag starts near the left edge, where iOS swipe-back also listens: the
  // page itself must not have slid. (Found by screenshot review on Nov 29.)
  await expect(visible(page)).toHaveCSS('transform', 'none');
});

Then('an undo toast says {string}', async ({ page }, text) => {
  await expect(page.getByTestId('app-toast')).toContainText(text);
});

Then('no read-and-unkept rows remain', async ({ page }) => {
  await expect(visible(page).locator('.row--read')).toHaveCount(0);
});

Then('the inbox lists {int} messages', async ({ page }, n) => {
  await expect(rows(page)).toHaveCount(n);
});

/** Prove the write reached the server: reload and count again from a cold cache
 * (the undo step already waited for every restore to be acknowledged). */
Then('after a reload the inbox lists {int} messages', async ({ page }, n) => {
  await page.reload();
  await expect(rows(page)).toHaveCount(n, { timeout: 30_000 });
});

When('I tap keep on the message from {string}', async ({ page }, from) => {
  await row(page, from).first().getByTestId('row-keep').click();
});

Then('the message from {string} shows the kept badge', async ({ page }, from) => {
  await expect(row(page, from).first().getByTestId('row-kept-badge')).toBeVisible();
});

Then('the message from {string} shows no kept badge', async ({ page }, from) => {
  await expect(row(page, from).first().getByTestId('row-kept-badge')).toHaveCount(0);
});

When('I open the Trove tab', async ({ page }) => {
  await page.getByTestId('tab-kept').click();
  await expect(page).toHaveURL(/\/kept$/);
});

Then('only kept messages are listed, including one from {string}', async ({ page }, from) => {
  await expect(row(page, from).first()).toBeVisible();
  await expect(rows(page).filter({ hasNot: page.getByTestId('row-kept-badge') })).toHaveCount(0);
  await expect(visible(page).getByTestId('sweep-fab')).toHaveCount(0);
});
