import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { hydratedRows, openSheet, row, secondary, visible } from './visible';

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
  await secondary(page, 'detail-toggle-read', 'Mark unread');
  // The toggle now offers the opposite (its label is CSS-hidden on phones, still present).
  await expect(
    visible(page).getByTestId('detail-toggle-read').locator('.mail__rf-label'),
  ).toHaveText('Read');
});

Then('the message from {string} is unread', async ({ page }, from) => {
  await expect(row(page, from).first()).toHaveClass(/row--unread/);
});

Then('the message from {string} is read', async ({ page }, from) => {
  await expect(row(page, from).first()).not.toHaveClass(/row--unread/);
});

Then('the body says {string}', async ({ page }, text) => {
  await expect(visible(page).getByTestId('message-images-blocked')).toHaveText(new RegExp(text));
});

When('I show the images', async ({ page }) => {
  await visible(page).getByTestId('message-show-images').click();
});

Then("the body loads the sender's image", async ({ page }) => {
  await expect(visible(page).getByTestId('message-body').locator('img').first()).toHaveAttribute(
    'src',
    /^https?:/,
  );
});

Then('the body says nothing about hidden images', async ({ page }) => {
  await expect(visible(page).getByTestId('message-images-blocked')).toHaveCount(0);
});

When('I move it to the folder {string}', async ({ page }, name) => {
  const direct = visible(page).getByTestId('detail-move');
  if (await direct.isVisible()) {
    await direct.click();
    await openSheet(page).getByRole('button', { name, exact: true }).click();
    await expect(page.locator('ion-action-sheet:not(.overlay-hidden)')).toHaveCount(0);
    return;
  }
  // Phones: Move lives behind More, each folder its own line.
  await secondary(page, 'detail-move', `Move to ${name}`);
});

When('I open the folder {string}', async ({ page }, name) => {
  await visible(page).locator('ion-item.hydrated').first().waitFor();
  await visible(page).getByTestId('folder-row').filter({ hasText: name }).click();
  await expect(visible(page).getByTestId('screen-title')).toHaveText(name);
});

When('I send the message from {string} back to the inbox', async ({ page }, from) => {
  await row(page, from).first().getByTestId('row-restore').click();
});

Then('the message was sent to {string} and copied to {string}', async ({ page }, to, cc) => {
  await expect(visible(page).getByTestId('message-recipients')).toHaveText(`To ${to} · Cc ${cc}`);
});
