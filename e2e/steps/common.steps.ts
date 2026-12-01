import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { landInInbox } from './visible';
import { visible } from './visible';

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
  await landInInbox(page);
});

Given('a visitor opens the app at the root', async ({ page }) => {
  await page.goto('/');
});

Then('they land on the welcome screen', async ({ page }) => {
  // No redirect: the welcome screen renders in place of whatever was asked for —
  // on every stacked page, so take the topmost one.
  const welcome = visible(page).getByTestId('welcome').last();
  await expect(welcome).toContainText('Email that clears itself.');
  await expect(welcome.getByTestId('welcome-signin')).toHaveAttribute('href', '/signin');
});
