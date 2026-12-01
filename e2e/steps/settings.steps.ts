import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { navigate, rowAction, rows, visible } from './visible';

const { When, Then } = createBdd();

When('I open the You tab', async ({ page }) => {
  await navigate(page, 'side-you', 'tab-you');
  await expect(page).toHaveURL(/\/settings$/);
});

Then('my account email is shown', async ({ page }) => {
  await expect(visible(page).getByTestId('settings-email')).toHaveText(
    process.env.TEST_USERNAME ?? '',
  );
});

Then('the mailboxes {string} and {string} are listed', async ({ page }, a, b) => {
  await expect(visible(page).getByTestId('mailbox-row').filter({ hasText: a })).toBeVisible();
  await expect(visible(page).getByTestId('mailbox-row').filter({ hasText: b })).toBeVisible();
});

When('I choose the {string} appearance', async ({ page }, theme) => {
  await visible(page).getByTestId(`theme-${theme.toLowerCase()}`).click();
});

Then('the page renders in dark mode', async ({ page }) => {
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
});

Then('the page follows the system appearance', async ({ page }) => {
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
});

When('I sign out', async ({ page }) => {
  await visible(page).getByTestId('settings-signout').click();
});

When('I open the mailbox {string}', async ({ page }, name) => {
  await visible(page).locator('ion-item.hydrated').first().waitFor();
  await visible(page).getByTestId('mailbox-row').filter({ hasText: name }).click();
  await expect(visible(page).getByTestId('screen-title')).toHaveText(name);
});

When(
  'I choose the clean-up preset {string} with the date {string}',
  async ({ page }, preset, date) => {
    await visible(page).getByTestId(`nuke-preset-${preset.toLowerCase()}`).click();
    await visible(page).getByTestId('nuke-date').fill(date);
  },
);

Then('the clean-up offers to archive {int} messages', async ({ page }, n) => {
  await expect(visible(page).getByTestId('nuke-run')).toHaveText(`Archive ${n} messages`);
});

When('I confirm the clean-up', async ({ page }) => {
  await visible(page).getByTestId('nuke-run').click();
  await page.locator('ion-alert').getByRole('button', { name: 'Archive' }).click();
});

Then('the clean-up reports {int} archived', async ({ page }, n) => {
  await expect(visible(page).getByTestId('nuke-done')).toContainText(`Archived ${n} messages`);
});

When('I remove the mailbox', async ({ page }) => {
  await visible(page).getByTestId('mailbox-remove').click();
  const alert = page.locator('ion-alert:not(.overlay-hidden)');
  await alert.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page).toHaveURL(/\/settings$/);
});

Then('the mailbox {string} is no longer listed', async ({ page }, name) => {
  await expect(visible(page).getByTestId('mailbox-row').filter({ hasText: name })).toHaveCount(0);
});

When('I open the inbox from the tab bar', async ({ page }) => {
  await navigate(page, 'side-inbox', 'tab-mail');
  await expect(page).toHaveURL(/\/inbox$/);
});

When('I restore every archived message', async ({ page }) => {
  await visible(page).locator('ion-item.hydrated').first().waitFor();
  const archived = rows(page);
  while ((await archived.count()) > 0) {
    const n = await archived.count();
    await rowAction(page, archived.first(), 'row-restore', 'row-restore-option');
    await expect(archived).toHaveCount(n - 1, { timeout: 5000 });
  }
});

When('I delete my account', async ({ page }) => {
  await visible(page).getByTestId('settings-delete-account').click();
  const alert = page.locator('ion-alert:not(.overlay-hidden)');
  await alert.getByRole('button', { name: 'Delete', exact: true }).click();
});

Then('no mailboxes are listed', async ({ page }) => {
  await expect(visible(page).getByTestId('mailbox-empty')).toBeVisible();
  await expect(visible(page).getByTestId('mailbox-row')).toHaveCount(0);
});
