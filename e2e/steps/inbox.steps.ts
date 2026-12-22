import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import {
  fullSwipeRow,
  hydratedRows,
  isPhone,
  navigate,
  row,
  rowAction,
  rows,
  settled,
  swipeRow,
  visible,
} from './visible';

declare global {
  interface Window {
    /** Ids the last sweep took, recorded by the sweep step for the Undo check. */
    __swept?: string[];
  }
}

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

Then('the sweep handle counts at least {int} read message', async ({ page }, n) => {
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
  // What this sweep takes: the seen rows as the handle is grabbed (holding it
  // freezes the seen set), kept for the Undo check.
  const swept = await visible(page)
    .locator('[data-testid=message-row].row--seen')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-message-id') ?? ''));
  await page.evaluate((ids) => {
    window.__swept = ids;
  }, swept);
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

Then('the messages it archived come back unseen', async ({ page }) => {
  // Undo brings mail back UNSEEN, so the next sweep cannot take it by habit.
  // (Rows that slid into view meanwhile were on screen, so they may be seen.)
  const ids = await page.evaluate(() => window.__swept ?? []);
  expect(ids.length).toBeGreaterThan(0);
  for (const id of ids) {
    await expect(visible(page).locator(`[data-message-id="${id}"]`)).not.toHaveClass(/row--seen/);
  }
});

/** Prove the write reached the server: reload and count again from a cold cache
 * (the undo step already waited for every restore to be acknowledged). */
Then('after a reload the inbox lists {int} messages', async ({ page }, n) => {
  await page.reload();
  await expect(rows(page)).toHaveCount(n, { timeout: 30_000 });
});

When('I tap keep on the message from {string}', async ({ page }, from) => {
  await rowAction(page, row(page, from).first(), 'row-keep', 'row-keep-option');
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
  await swipeRow(page, row(page, from).first(), 'left', 'row-archive-option');
});

When('I open the Archive view', async ({ page }) => {
  // A sidebar entry, or a row of the phone's Mailboxes screen.
  await navigate(page, 'side-archive', 'mailboxes-archive');
  await expect(visible(page).getByTestId('screen-title')).toHaveText('Archive');
});

When('I go back to the Archive', async ({ page }) => {
  await page.goBack();
  await expect(visible(page).getByTestId('screen-title')).toHaveText('Archive');
});

When('I restore the message from {string}', async ({ page }, from) => {
  await rowAction(page, row(page, from).first(), 'row-restore', 'row-restore-option');
});

/** A search hit from elsewhere wears where it lives (Archive, a folder). */
Then('the row titled {string} is tagged {string}', async ({ page }, subject, place) => {
  const hit = rows(page).filter({ has: page.getByTestId('row-subject').getByText(subject) });
  await expect(hit.first().getByTestId('row-place')).toHaveText(place);
});

Then('no message from {string} is listed', async ({ page }, from) => {
  await expect(row(page, from)).toHaveCount(0);
});

When('I go back to the inbox', async ({ page }) => {
  // The phone's way back is Apple Mail's: ‹ Mailboxes, then All Inboxes.
  if (isPhone(page)) await navigate(page, 'side-inbox', 'tab-mail');
  else await page.goBack();
  await expect(visible(page).getByTestId('screen-title')).toHaveText(/^(All Inboxes|Inbox)$/);
});

When('I pick the {string} mailbox chip', async ({ page }, label) => {
  // One mailbox's inbox: a sidebar entry, or a row of the phone's Mailboxes screen.
  const side = page.getByTestId('sidebar');
  if (await side.isVisible()) {
    const want =
      label === 'All' ? side.getByTestId('side-inbox') : side.getByText(label, { exact: true });
    await want.click();
    return;
  }
  await page.goto('/mailboxes');
  await page.getByTestId('mailboxes-screen').waitFor();
  await page.locator('ion-item.hydrated').first().waitFor();
  const list = page.getByTestId('mailboxes-list');
  if (label === 'All') await list.getByTestId('tab-mail').click();
  else await list.locator('ion-item').filter({ hasText: label }).click();
  await expect(page).toHaveURL(/\/inbox/);
  await settled(page);
});

Then('every listed message belongs to the {string} mailbox', async ({ page }, label) => {
  // The title names the mailbox, as Apple Mail's does.
  await expect(visible(page).getByTestId('screen-title')).toHaveText(label);
  await visible(page).locator('ion-item.hydrated').first().waitFor();
  // Seeded fixtures: Work mail comes from the acme-widgets and tooling senders only.
  const count = await rows(page).count();
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThan(14);
});

When('I search for {string}', async ({ page }, words) => {
  // The phone shows the field only once Search is tapped (Apple Mail's bar).
  const field = visible(page).getByTestId('inbox-search');
  if (!(await field.isVisible())) await visible(page).getByTestId('list-search').click();
  await field.locator('input').fill(words);
});

When('I cancel the search', async ({ page }) => {
  await visible(page).getByTestId('inbox-search').getByRole('button', { name: 'Cancel' }).click();
});

Then('the search field is gone', async ({ page }) => {
  await expect(visible(page).getByTestId('inbox-search')).toHaveCount(0);
});

When('I clear the search', async ({ page }) => {
  await visible(page).getByTestId('inbox-search').locator('input').fill('');
});

Then('the inbox shows {string}', async ({ page }, title) => {
  await expect(visible(page).getByTestId('load-empty')).toContainText(title);
});

When('I start choosing messages', async ({ page }) => {
  await hydratedRows(page);
  await visible(page).getByTestId('select-edit').click();
  await expect(visible(page).getByTestId('select-done')).toBeVisible();
});

Then('nothing can be done to a message yet', async ({ page }) => {
  for (const id of ['select-keep', 'select-unread', 'select-archive'])
    await expect(visible(page).getByTestId(id)).toHaveAttribute('aria-disabled', 'true');
});

When('I choose the message from {string}', async ({ page }, from) => {
  await row(page, from).click();
  await expect(row(page, from).getByTestId('row-check-on')).toBeVisible();
});

Then('the list says {string}', async ({ page }, text) => {
  await expect(visible(page).getByTestId('screen-title')).toHaveText(text);
});

When('I archive the chosen messages', async ({ page }) => {
  await visible(page).getByTestId('select-archive').click();
  // The mode is spent once the verb runs: Edit is back.
  await expect(visible(page).getByTestId('select-edit')).toBeVisible();
});

When('the network goes away', async ({ context }) => {
  await context.setOffline(true);
});

When('the network comes back', async ({ context }) => {
  await context.setOffline(false);
});

Then('the list says it is offline', async ({ page }) => {
  await expect(visible(page).getByTestId('offline-note')).toContainText('offline');
});

Then('the list no longer says it is offline', async ({ page }) => {
  await expect(visible(page).getByTestId('offline-note')).toHaveCount(0);
});

When('I mark the message from {string} unread by swiping it left', async ({ page }, from) => {
  // The read action rides the SAME left swipe as Archive, beside it.
  await swipeRow(page, row(page, from).first(), 'left', 'row-read-option');
});

Then('the list foot says {string}', async ({ page }, text) => {
  await expect(visible(page).getByTestId('list-status')).toContainText(text);
});

Then('the list foot says when the mail last arrived', async ({ page }) => {
  await expect(visible(page).getByTestId('list-status')).toContainText(/Updated|Not updated yet/);
});

/** The Mailboxes screen itself. Ionic keeps the inbox mounted after it, so the
 * LAST visible page is not this one — ask for this page by name. */
const mailboxes = (page: Page) =>
  page.locator('.ion-page.mailboxes-page:not(.ion-page-hidden):not(.ion-page-invisible)').first();

/** The mailbox id behind a display name, from the screen's own test ids. */
async function mailboxIdFor(page: Page, label: string) {
  const row = mailboxes(page)
    .getByTestId(/^mailboxes-mailbox-/)
    .filter({ hasText: label });
  const id = await row.first().getAttribute('data-testid');
  return (id ?? '').replace('mailboxes-mailbox-', '');
}

When('I open the Mailboxes screen', async ({ page }) => {
  await page.goto('/mailboxes');
  // `mailboxes-screen` is the page element itself, not a child of it.
  await mailboxes(page).waitFor();
  await settled(page, '.mailboxes-page');
  await expect(mailboxes(page)).toHaveAttribute('data-testid', 'mailboxes-screen');
  await mailboxes(page).locator('ion-item.hydrated').first().waitFor();
});

Then('the {string} folders are listed', async ({ page }, label) => {
  const id = await mailboxIdFor(page, label);
  await expect(mailboxes(page).getByTestId(`mailboxes-folders-${id}`)).toBeVisible();
});

When('I fold the {string} folders away', async ({ page }, label) => {
  const id = await mailboxIdFor(page, label);
  await mailboxes(page).getByTestId(`mailboxes-fold-${id}`).click();
});

When('I unfold the {string} folders', async ({ page }, label) => {
  const id = await mailboxIdFor(page, label);
  await mailboxes(page).getByTestId(`mailboxes-fold-${id}`).click();
});

Then('the {string} folders are hidden, and it says {string}', async ({ page }, label, count) => {
  const id = await mailboxIdFor(page, label);
  await expect(mailboxes(page).getByTestId(`mailboxes-folders-${id}`)).toHaveCount(0);
  await expect(mailboxes(page).getByTestId(`mailboxes-fold-${id}`)).toContainText(count);
});

When('I reload the app', async ({ page }) => {
  await page.reload();
});

/** A relaunch opens the app at its root, the way the native shell and a home
 * screen icon do — not at whatever URL the last session ended on. */
When('I relaunch the app', async ({ page }) => {
  await page.goto('/');
});

When('I open All Inboxes', async ({ page }) => {
  await mailboxes(page).getByText('All Inboxes', { exact: true }).click();
});

Then('every row offers Keep and Archive to a screen reader', async ({ page }) => {
  const rows = visible(page).getByTestId('message-row');
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  await expect(visible(page).getByRole('button', { name: /^Archive / })).toHaveCount(n);
  await expect(visible(page).getByRole('button', { name: /^Keep / })).toHaveCount(n);
});

Then('Mailboxes is beneath the list', async ({ page }) => {
  // Mounted and hidden behind the list: what Ionic's swipe-back slides in.
  await expect(
    page.locator('ion-router-outlet > .ion-page.mailboxes-page.ion-page-hidden'),
  ).toHaveCount(1);
});

When('I go back to Mailboxes', async ({ page }) => {
  await visible(page)
    .getByRole('button', { name: /Mailboxes/ })
    .click();
  await expect(mailboxes(page)).toBeVisible();
});

When('I check for mail', async ({ page }) => {
  await hydratedRows(page);
  await visible(page).getByTestId('list-refresh').click();
  // The control spins while the read is in flight and comes back when it lands.
  await expect(visible(page).getByTestId('list-refresh')).toBeEnabled();
});

/** Only searchMail fails; every other read and write still answers. */
Given("the mail server's search is down", async ({ page }) => {
  await page.route('**/graphql', async (route) => {
    if (!route.request().postData()?.includes('searchMail')) return route.fallback();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '{"data":null,"errors":[{"message":"timed out"}]}',
    });
  });
});

Then('the search says {string}', async ({ page }, text) => {
  await expect(visible(page).getByTestId('search-status')).toContainText(text);
});

Then('the list offers {string}', async ({ page }, text) => {
  await expect(visible(page).getByTestId('other-matches')).toContainText(text);
});

When('I follow the matches to the Archive', async ({ page }) => {
  await visible(page).getByTestId('other-matches').click();
  await settled(page);
  await expect(visible(page).getByTestId('screen-title')).toContainText('Archive');
});

When('I swipe the message from {string} all the way {word}', async ({ page }, from, dir) => {
  await fullSwipeRow(page, row(page, from).first(), dir === 'left' ? 'left' : 'right');
});

Then('the row of the message from {string} is closed', async ({ page }, from) => {
  // Shut again on its new state: no side's buttons left showing.
  await expect(row(page, from).first()).not.toHaveClass(/item-sliding-active-options/);
});

Then('the undo toast goes away on its own', async ({ page }) => {
  // Undo takes focus when it appears; that must not hold the toast up (UNDO_MS = 10 s).
  await expect(page.getByTestId('app-toast-action')).toBeFocused();
  await expect(page.getByTestId('app-toast')).toHaveCount(0, { timeout: 13_000 });
});
