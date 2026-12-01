import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { navigate, secondary, visible } from './visible';

const { When, Then } = createBdd();

/** The compose screen's title: the page header on phones, the pane's own bar on
 * wide screens (where the page header still says Inbox). */
const composeTitled = (page: Page, title: string) =>
  expect(
    visible(page)
      .locator('[data-testid="compose-title"], [data-testid="screen-title"]')
      .filter({ hasText: new RegExp(`^${title}$`) }),
  ).toHaveCount(1);

When('I start a reply', async ({ page }) => {
  await secondary(page, 'detail-reply', 'Reply');
  await composeTitled(page, 'Reply');
});

When('I start a reply to all', async ({ page }) => {
  await secondary(page, 'detail-reply-all', 'Reply All');
  await composeTitled(page, 'Reply all');
});

Then('the draft copies {string}', async ({ page }, cc) => {
  await expect(visible(page).getByTestId('compose-field-Cc')).toHaveAttribute('data-value', cc);
});

When('I start a forward', async ({ page }) => {
  await secondary(page, 'detail-forward', 'Forward');
  await composeTitled(page, 'Forward');
});

When('I start a new message', async ({ page }) => {
  await visible(page)
    .locator('[data-testid="open-compose"]:visible, [data-testid="side-compose"]:visible')
    .first()
    .click();
  await composeTitled(page, 'New message');
});

Then(
  'the draft is addressed to {string} with the subject {string}',
  async ({ page }, to, subject) => {
    await expect(visible(page).getByTestId('compose-field-To')).toHaveAttribute('data-value', to);
    await expect(visible(page).getByLabel('Subject', { exact: true })).toHaveValue(subject);
  },
);

Then('the draft quotes {string}', async ({ page }, text) => {
  // The quote is shown as a quote under the writing area, not as "> " lines in it.
  await expect(visible(page).getByTestId('compose-quote')).toContainText(text);
  await expect(visible(page).getByTestId('compose-body')).not.toHaveValue(/^> /m);
});

Then('the draft cannot be sent yet because {string}', async ({ page }, why) => {
  await expect(visible(page).getByTestId('compose-problem')).toHaveText(why);
  // Send stays reachable and says why it cannot fire, rather than disappearing
  // from the tab order: its own button carries the state Ionic copies inward.
  const send = visible(page).getByTestId('compose-send');
  await expect(send.locator('button')).toHaveAttribute('aria-disabled', 'true');
  await expect(send.locator('button')).toHaveAttribute('aria-describedby', 'compose-problem');
  // Pressing it does nothing but leave the reason standing.
  await send.click();
  await expect(visible(page).getByTestId('compose-problem')).toHaveText(why);
});

When('I address it to {string} with the subject {string}', async ({ page }, to, subject) => {
  await visible(page).getByLabel('To', { exact: true }).fill(to);
  await visible(page).getByLabel('Subject', { exact: true }).fill(subject);
});

When('I write {string} and send', async ({ page }, text) => {
  const body = visible(page).getByTestId('compose-body');
  await body.fill(`${text}${await body.inputValue()}`);
  await visible(page).getByTestId('compose-send').click();
});

Then('a toast says {string}', async ({ page }, text) => {
  await expect(page.getByTestId('app-toast')).toContainText(text);
});

When('I cancel the draft', async ({ page }) => {
  await visible(page).getByTestId('compose-cancel').click();
});

Then('I am asked whether to keep the draft', async ({ page }) => {
  await expect(page.locator('ion-alert')).toContainText('Keep this draft?');
});

When('I keep writing', async ({ page }) => {
  await page.locator('ion-alert').getByRole('button', { name: 'Cancel' }).click();
  // A controlled ion-alert stays mounted (hidden) once dismissed.
  await expect(page.locator('ion-alert')).toBeHidden();
});

When('I delete the draft', async ({ page }) => {
  await page.locator('ion-alert').getByRole('button', { name: 'Delete Draft' }).click();
});

When('I save the draft', async ({ page }) => {
  await page.locator('ion-alert').getByRole('button', { name: 'Save Draft' }).click();
});

When('I open Drafts', async ({ page }) => {
  await navigate(page, 'side-drafts', 'mailboxes-drafts');
  await expect(visible(page).getByTestId('screen-title')).toHaveText('Drafts');
});

Then('Drafts lists {int} draft, {string} to {string}', async ({ page }, n, subject, to) => {
  const rows = visible(page).getByTestId('draft-row');
  await expect(rows).toHaveCount(n);
  await expect(rows.first()).toContainText(subject);
  await expect(rows.first()).toContainText(to);
});

When('I open that draft', async ({ page }) => {
  await visible(page).getByTestId('draft-row').first().click();
  await expect(visible(page).getByTestId('compose-field-To')).toBeVisible();
});

Then('Drafts is empty', async ({ page }) => {
  await expect(visible(page).getByTestId('drafts-empty')).toBeVisible();
});

When('I attach the file {string}', async ({ page }, name) => {
  // The fake backend's storage stand-in keeps the bytes in memory (see
  // e2e/fake/storage.ts), so this is the same path production takes.
  await visible(page)
    .getByTestId('compose-file-input')
    .setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from('a note') });
});

Then('the draft lists the attachment {string}', async ({ page }, name) => {
  await expect(visible(page).getByTestId('draft-file')).toContainText(name);
});

When('I remove the attachment {string}', async ({ page }, name) => {
  await visible(page)
    .getByRole('button', { name: `Remove ${name}` })
    .click();
});

Then('the draft lists no attachments', async ({ page }) => {
  await expect(visible(page).getByTestId('draft-files')).toHaveCount(0);
});
