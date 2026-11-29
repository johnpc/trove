import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { rows, visible } from './visible';

const { When, Then } = createBdd();

/** Sign in the way a real first-time user does: from the welcome screen's
 * button, not by typing /signin. (The router once wedged on exactly this path.) */
When('I sign in from the welcome screen', async ({ page }) => {
  const username = process.env.TEST_USERNAME;
  const password = process.env.TEST_PASSWORD;
  if (!username || !password) throw new Error('TEST_USERNAME / TEST_PASSWORD are required');
  await visible(page).getByTestId('welcome-signin').click();
  await expect(page).toHaveURL(/\/signin$/);
  await page.getByLabel('Email').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/inbox$/, { timeout: 30_000 });
});

When('I go back', async ({ page }) => {
  await page.goBack();
});

Then('I am on the inbox', async ({ page }) => {
  await expect(page).toHaveURL(/\/inbox$/);
  await expect(rows(page).first()).toBeVisible();
});
