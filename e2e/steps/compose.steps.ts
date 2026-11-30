import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { visible } from './visible';

const { When, Then } = createBdd();

When('I start a reply', async ({ page }) => {
  await visible(page).getByTestId('detail-reply').click();
  await expect(visible(page).getByTestId('screen-title')).toHaveText('Reply');
});

When('I start a reply to all', async ({ page }) => {
  await visible(page).getByTestId('detail-reply-all').click();
  await expect(visible(page).getByTestId('screen-title')).toHaveText('Reply all');
});

Then('the draft copies {string}', async ({ page }, cc) => {
  await expect(visible(page).getByLabel('Cc', { exact: true })).toHaveValue(cc);
});

When('I start a forward', async ({ page }) => {
  await visible(page).getByTestId('detail-forward').click();
  await expect(visible(page).getByTestId('screen-title')).toHaveText('Forward');
});

When('I start a new message', async ({ page }) => {
  await visible(page)
    .locator('[data-testid="open-compose"]:visible, [data-testid="side-compose"]:visible')
    .first()
    .click();
  await expect(visible(page).getByTestId('screen-title')).toHaveText('New message');
});

Then(
  'the draft is addressed to {string} with the subject {string}',
  async ({ page }, to, subject) => {
    await expect(visible(page).getByLabel('To', { exact: true })).toHaveValue(to);
    await expect(visible(page).getByLabel('Subject', { exact: true })).toHaveValue(subject);
  },
);

Then('the draft quotes {string}', async ({ page }, text) => {
  await expect(visible(page).getByTestId('compose-body')).toHaveValue(new RegExp(`> .*${text}`));
});

Then('the draft cannot be sent yet because {string}', async ({ page }, why) => {
  await expect(visible(page).getByTestId('compose-problem')).toHaveText(why);
  // ion-button is a custom element: Ionic marks disabled with a class, not the attribute.
  await expect(visible(page).getByTestId('compose-send')).toHaveClass(/button-disabled/);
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

Then('I am asked whether to discard the message', async ({ page }) => {
  await expect(page.locator('ion-alert')).toContainText('Discard this message?');
});

When('I keep writing', async ({ page }) => {
  await page.locator('ion-alert').getByRole('button', { name: 'Keep writing' }).click();
  // A controlled ion-alert stays mounted (hidden) once dismissed.
  await expect(page.locator('ion-alert')).toBeHidden();
});

When('I discard the message', async ({ page }) => {
  await page.locator('ion-alert').getByRole('button', { name: 'Discard' }).click();
});
