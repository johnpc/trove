import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { hydratedRows, visible } from './visible';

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
