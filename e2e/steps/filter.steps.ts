import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { hydratedRows, visible } from './visible';

const { When, Then } = createBdd();

/** Beside a sidebar the filter is a segment over the list column. */
When('I open the {string} view from the list header', async ({ page }, label: string) => {
  await hydratedRows(page);
  await visible(page).getByTestId(`kind-${label.toLowerCase()}`).click();
  await expect(page).toHaveURL(label === 'All' ? /\/inbox(\?(?!.*f=).*)?$/ : /f=/);
});

/** On a phone it is the bottom bar's sheet. */
When('I filter the list to {string}', async ({ page }, label: string) => {
  await hydratedRows(page);
  await visible(page).getByTestId('list-filter').click();
  await page
    .locator('ion-action-sheet:not(.overlay-hidden)')
    .getByRole('button', { name: label, exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`f=${label.toLowerCase()}`));
});

Then('every listed message is kept', async ({ page }) => {
  // One condition that waits for the list to settle: a snapshot of the rows
  // taken mid-render (14 going to 4) is a race, not an assertion.
  const rows = visible(page).getByTestId('message-row');
  await expect(rows.first()).toBeVisible();
  await expect(visible(page).locator('[data-testid="message-row"]:not(.row--kept)')).toHaveCount(0);
});

Then('the list says it is showing kept only', async ({ page }) => {
  await expect(visible(page).getByTestId('kind-note')).toHaveText(/Showing kept only/);
});

When('I show all again', async ({ page }) => {
  await visible(page).getByTestId('kind-note-all').click();
  await expect(visible(page).getByTestId('kind-note')).toHaveCount(0);
});
