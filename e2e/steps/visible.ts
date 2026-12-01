import { expect, type Page } from '@playwright/test';

/** Ionic keeps the previous pages mounted (hidden) in the router outlet, and a
 * hidden page can hold the SAME screen as the visible one (e.g. "/" and "/inbox"
 * both render the inbox). Ionic marks stacked pages hidden OR invisible depending
 * on how they left; every locator therefore scopes to the page on screen. */
export const visible = (page: Page) =>
  page.locator('.ion-page:not(.ion-page-hidden):not(.ion-page-invisible)').last();

export const rows = (page: Page) => visible(page).getByTestId('message-row');

export const row = (page: Page, from: string) =>
  rows(page).filter({ has: page.getByTestId('row-from').getByText(from) });

/** ion-item follows its routerLink only once hydrated — never click a row before that. */
export const hydratedRows = (page: Page) =>
  visible(page).locator('ion-item.hydrated').first().waitFor();

/** The sheet that is actually open: a controlled ion-action-sheet stays mounted
 * (hidden) once dismissed, so several can exist at once. */
export const openSheet = (page: Page) => page.locator('ion-action-sheet:not(.overlay-hidden)');

/** On a phone the varying actions live behind "More"; elsewhere each is its own
 * button. Tap whichever this screen shows. */
export async function secondary(page: Page, testId: string, moreLabel: string) {
  const direct = visible(page).getByTestId(testId);
  if (await direct.isVisible()) return direct.click();
  await visible(page).getByTestId('detail-more').click();
  await page
    .locator('ion-action-sheet')
    .getByRole('button', { name: moreLabel, exact: true })
    .click();
  await expect(page.locator('ion-action-sheet:not(.overlay-hidden)')).toHaveCount(0);
}
