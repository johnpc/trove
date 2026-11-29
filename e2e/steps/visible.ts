import type { Page } from '@playwright/test';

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
