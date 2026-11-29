import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { When, Then } = createBdd();

When('the visitor opens an unknown URL', async ({ page }) => {
  await page.goto('/this-route-does-not-exist');
});

Then('the not-found screen offers a way back to the inbox', async ({ page }) => {
  await expect(page.getByTestId('not-found')).toBeVisible();
  await expect(page.getByTestId('not-found-home')).toHaveAttribute('href', '/inbox');
});
