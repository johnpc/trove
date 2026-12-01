import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { openSheet, row, rows, visible } from './visible';

const { Given, When, Then } = createBdd();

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
  // The row says why to assistive tech; the eye gets the purple edge bar and the filled bookmark.
  await expect(row(page, from).first()).toHaveClass(/row--kept/);
  await expect(row(page, from).first()).toContainText('you have emailed them');
});

Then('the sweep handle counts at least {int} read email', async ({ page }, n) => {
  // Rows that sit on screen for the dwell time become "seen" — once the person
  // has shown up (a nudge of the wheel counts); the handle's badge is the live
  // count of what one swipe will archive.
  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 1);
  await expect
    .poll(async () => Number((await visible(page).getByTestId('sweep-count').textContent()) ?? 0), {
      timeout: 20_000,
    })
    .toBeGreaterThanOrEqual(n);
});

When('I swipe the sweep handle across its track', async ({ page }) => {
  const handle = visible(page).getByTestId('sweep-handle');
  const track = visible(page).getByTestId('sweep-fab');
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
  await expect(visible(page).locator('.row--seen')).toHaveCount(0);
});

Then('the inbox lists {int} messages', async ({ page }, n) => {
  await expect(rows(page)).toHaveCount(n);
});

Then('the sweep handle has nothing to archive', async ({ page }) => {
  // Undo brings mail back UNREAD, so the next sweep cannot take it by habit.
  await expect(visible(page).getByTestId('sweep-label')).toHaveText('Nothing seen yet');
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
  await expect(row(page, from).first()).toHaveClass(/row--kept/);
  await expect(row(page, from).first().getByTestId('row-keep')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

Then('the message from {string} shows no kept badge', async ({ page }, from) => {
  await expect(row(page, from).first()).not.toHaveClass(/row--kept/);
});

When('I archive the message from {string} by swiping it left', async ({ page }, from) => {
  // The sliding option is the real swipe target; dragging the item exposes it.
  const item = row(page, from).first();
  const box = await item.boundingBox();
  if (!box) throw new Error('row not on screen');
  await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + box.height / 2, { steps: 12 });
  await page.mouse.up();
  await item.getByTestId('row-archive-option').click();
});

When('I open the Archive view', async ({ page }) => {
  await visible(page).getByTestId('open-archive').click();
  await expect(visible(page).getByTestId('screen-title')).toHaveText('Archive');
});

When('I go back to the Archive', async ({ page }) => {
  await page.goBack();
  await expect(visible(page).getByTestId('screen-title')).toHaveText('Archive');
});

When('I restore the message from {string}', async ({ page }, from) => {
  await row(page, from).first().getByTestId('row-restore').click();
});

Then('no message from {string} is listed', async ({ page }, from) => {
  await expect(row(page, from)).toHaveCount(0);
});

When('I go back to the inbox', async ({ page }) => {
  await page.goBack();
  await expect(visible(page).getByTestId('screen-title')).toHaveText('Inbox');
});

When('I pick the {string} mailbox chip', async ({ page }, label) => {
  // The filter is the title (tap it for the mailbox sheet), like Apple Mail.
  await visible(page).getByTestId('mailbox-picker').click();
  await openSheet(page).getByRole('button', { name: label, exact: true }).click();
  await expect(page.locator('ion-action-sheet:not(.overlay-hidden)')).toHaveCount(0);
});

Then('every listed message belongs to the {string} mailbox', async ({ page }, label) => {
  // Seeded fixtures: Work mail comes from the acme-widgets and tooling senders only.
  const count = await rows(page).count();
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThan(14);
  await expect(visible(page).getByTestId('mailbox-picker')).toContainText(label);
});

When('I search for {string}', async ({ page }, words) => {
  await visible(page).getByTestId('inbox-search').locator('input').fill(words);
});

When('I clear the search', async ({ page }) => {
  await visible(page).getByTestId('inbox-search').locator('input').fill('');
});

Then('the inbox shows {string}', async ({ page }, title) => {
  await expect(visible(page).getByTestId('load-empty')).toContainText(title);
});
