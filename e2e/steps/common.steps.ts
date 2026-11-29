import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { Given, Then } = createBdd();

/** Sign in through the real form as the seeded test account. */
Given('I am signed in', async ({ page }) => {
  const username = process.env.TEST_USERNAME;
  const password = process.env.TEST_PASSWORD;
  if (!username || !password) throw new Error('TEST_USERNAME / TEST_PASSWORD are required');
  await page.goto('/signin');
  await page.getByLabel('Email').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/inbox$/, { timeout: 30_000 });
});

Given('a visitor opens the app at the root', async ({ page }) => {
  await page.goto('/');
});

Then('they land on the welcome screen', async ({ page }) => {
  await expect(page).toHaveURL(/\/welcome$/);
  await expect(page.getByTestId('welcome')).toContainText('Email that clears itself.');
  await expect(page.getByTestId('welcome-signin')).toHaveAttribute('href', '/signin');
});
