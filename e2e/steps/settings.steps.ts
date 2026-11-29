import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { visible } from './visible';

const { When, Then } = createBdd();

When('I open the You tab', async ({ page }) => {
  await visible(page).getByTestId('tab-you').click();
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
