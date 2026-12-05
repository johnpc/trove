import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import {
  hydratedRows,
  openSheet,
  row,
  rowAction,
  secondary,
  sheetButton,
  visible,
} from './visible';

const { When, Then } = createBdd();

When('I open the message titled {string}', async ({ page }, subject) => {
  await hydratedRows(page);
  await visible(page).getByTestId('row-subject').getByText(subject).first().click();
  await expect(page).toHaveURL(/\/mail\//);
});

Then('the message detail shows {string} in the body', async ({ page }, text) => {
  await expect(visible(page).getByTestId('message-detail')).toBeVisible();
  await expect(visible(page).getByTestId('message-body')).toContainText(text);
});

When('I archive it from the detail screen', async ({ page }) => {
  await visible(page).getByTestId('detail-archive').click();
  await expect(page).toHaveURL(/\/inbox$/);
});

Then('no message titled {string} is listed', async ({ page }, subject) => {
  await expect(visible(page).getByTestId('row-subject').getByText(subject)).toHaveCount(0);
});

Then('a message titled {string} is listed', async ({ page }, subject) => {
  await expect(visible(page).getByTestId('row-subject').getByText(subject).first()).toBeVisible();
});

Then('after a reload a message titled {string} is listed', async ({ page }, subject) => {
  await page.reload();
  await expect(visible(page).getByTestId('row-subject').getByText(subject).first()).toBeVisible({
    timeout: 30_000,
  });
});

When('I mark it unread', async ({ page }) => {
  await secondary(page, 'detail-toggle-read', 'Mark as Unread');
  // The toggle now offers the opposite.
  if (await visible(page).locator('.phone-bar').isVisible()) {
    await visible(page).getByTestId('detail-reply').click();
    await expect(openSheet(page).getByRole('button', { name: 'Mark as Read' })).toBeVisible();
    await sheetButton(page, 'Cancel');
    await expect(openSheet(page)).toHaveCount(0);
  } else {
    await expect(
      visible(page).getByTestId('detail-toggle-read').locator('.mail__rf-label'),
    ).toHaveText('Read');
  }
});

Then('the message from {string} is unread', async ({ page }, from) => {
  await expect(row(page, from).first()).toHaveClass(/row--unread/);
});

Then('the message from {string} is read', async ({ page }, from) => {
  await expect(row(page, from).first()).not.toHaveClass(/row--unread/);
});

Then("the body loads the sender's image", async ({ page }) => {
  await expect(visible(page).getByTestId('message-body').locator('img').first()).toHaveAttribute(
    'src',
    /^https?:/,
  );
});

Then('the first row is addressed {string}', async ({ page }, line) => {
  await expect(visible(page).getByTestId('row-from').first()).toHaveText(line);
});

Then('the message offers to unsubscribe', async ({ page }) => {
  await expect(visible(page).getByTestId('message-unsubscribe')).toContainText('mailing list');
});

When('I unsubscribe', async ({ page }) => {
  await visible(page).getByTestId('message-unsubscribe-button').click();
});

Then('the message says I left the list', async ({ page }) => {
  await expect(visible(page).getByTestId('message-unsubscribe')).toContainText(
    'left this mailing list',
  );
});

When('I move it to the folder {string}', async ({ page }, name) => {
  // The same folder sheet on every screen: the phone's bar and the pane's menu.
  await visible(page).getByTestId('detail-move').click();
  await sheetButton(page, name);
  await expect(openSheet(page)).toHaveCount(0);
});

When('I open the folder {string}', async ({ page }, name) => {
  await visible(page).locator('ion-item.hydrated').first().waitFor();
  await visible(page).getByTestId('folder-row').filter({ hasText: name }).click();
  await expect(visible(page).getByTestId('screen-title')).toHaveText(name);
});

When('I send the message from {string} back to the inbox', async ({ page }, from) => {
  await rowAction(page, row(page, from).first(), 'row-restore', 'row-restore-option');
});

Then('the message was sent to {string} and copied to {string}', async ({ page }, to, cc) => {
  if (await visible(page).locator('.phone-bar').isVisible()) {
    // The phone keeps addresses behind "To: … ›", as Apple Mail does.
    await visible(page).getByTestId('message-details-toggle').click();
    const details = visible(page).getByTestId('message-details');
    // One person per line there: name, then the address.
    for (const name of [...to.split(', '), ...cc.split(', ')])
      await expect(details).toContainText(name);
    return;
  }
  await expect(visible(page).getByTestId('message-recipients')).toHaveText(`To ${to} · Cc ${cc}`);
});

Then('the message lists the attachments {string}', async ({ page }, names) => {
  const files = visible(page).getByTestId('message-attachment');
  await expect(files).toHaveCount(names.split(', ').length);
  for (const [i, name] of names.split(', ').entries())
    await expect(files.nth(i)).toContainText(name);
});

Then('the message row shows a paperclip', async ({ page }) => {
  // The row is still mounted under the page (phone) or beside it (wide): either way it carries the clip.
  await expect(page.getByTestId('row-clip').first()).toBeAttached();
});

When('I open the attachment {string}', async ({ page }, name) => {
  const popup = page.waitForEvent('popup');
  await visible(page).getByTestId('message-attachment').filter({ hasText: name }).click();
  const tab = await popup;
  await tab.waitForURL(/__attachment\//);
  await expect(tab).toHaveURL(new RegExp(encodeURIComponent(name)));
  await tab.close();
});

Then('a tab opens showing {string}', async ({ page }, name) => {
  // Opened and checked in the step above (the popup is gone by now); the button is back at rest.
  await expect(
    visible(page).getByTestId('message-attachment').filter({ hasText: name }),
  ).toBeEnabled();
});

Then('the conversation lists {int} more message, from {string}', async ({ page }, n, from) => {
  const strip = visible(page).getByTestId('message-conversation');
  await expect(strip).toContainText(`${n} more in this conversation`);
  await expect(strip.getByTestId('conversation-row')).toHaveCount(n);
  await expect(strip.getByTestId('conversation-row').first()).toContainText(from);
});

When('I open that message from the conversation', async ({ page }) => {
  await visible(page).getByTestId('conversation-row').first().click();
  await expect(visible(page).getByTestId('message-detail')).toBeVisible();
});

When('I open the message details', async ({ page }) => {
  await visible(page).getByTestId('message-details-toggle').click();
  await expect(visible(page).getByTestId('message-details')).toBeVisible();
});

Then('the details list the address {string}', async ({ page }, address) => {
  await expect(
    visible(page).getByTestId('details-address').filter({ hasText: address }),
  ).toBeVisible();
});

When('I copy the address {string}', async ({ page }, address) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await visible(page)
    .getByRole('button', { name: `Copy ${address}` })
    .click();
});

Then('the clipboard holds {string}', async ({ page }, text) => {
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(text);
});

Then("the message shows the sender's HTML containing {string}", async ({ page }, text) => {
  const body = visible(page).getByTestId('message-body');
  await expect(body).toHaveClass(/mail__body--html/);
  await expect(body).toContainText(text);
  await expect(visible(page).getByTestId('message-body-note')).toHaveCount(0);
});
