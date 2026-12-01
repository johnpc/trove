import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { hydratedRows, visible } from './visible';

const { When, Then } = createBdd();

/** Wide screens: a row opens in the pane (`?m=`), never on its own page. */
When('I open the message {string} beside the list', async ({ page }, subject) => {
  await hydratedRows(page);
  await visible(page).getByTestId('row-subject').getByText(subject).first().click();
  await expect(visible(page).getByTestId('reading-pane').getByTestId('message-subject')).toHaveText(
    subject,
  );
  await expect(page).toHaveURL(/\/inbox\?.*m=/);
});

Then('the draft sits beside the list, addressed to {string}', async ({ page }, to) => {
  const pane = visible(page).getByTestId('compose-pane');
  await expect(pane.getByTestId('compose-title')).toHaveText('Reply');
  await expect(pane.getByTestId('compose-field-To')).toHaveAttribute('data-value', to);
  await expect(visible(page).getByTestId('message-row').first()).toBeVisible();
  await expect(page).toHaveURL(/\/inbox\?.*compose=1/);
});

Then('the row {string} stays selected', async ({ page }, subject) => {
  const row = visible(page)
    .getByTestId('message-row')
    .filter({ has: page.getByTestId('row-subject').getByText(subject) });
  await expect(row.first()).toHaveClass(/row--selected/);
});

Then('the pane shows nothing selected and the list is still there', async ({ page }) => {
  await expect(visible(page).getByTestId('pane-empty')).toBeVisible();
  await expect(visible(page).getByTestId('compose-pane')).toHaveCount(0);
  await expect(visible(page).getByTestId('message-row').first()).toBeVisible();
});

When('I write {string} into the draft', async ({ page }, text) => {
  const body = visible(page).getByTestId('compose-body');
  await body.fill(`${text}${await body.inputValue()}`);
});

When('I click the row {string}', async ({ page }, subject) => {
  await visible(page).getByTestId('row-subject').getByText(subject).first().click();
});

Then('the draft is still open', async ({ page }) => {
  await expect(visible(page).getByTestId('compose-pane')).toBeVisible();
  await expect(page).toHaveURL(/compose=1/);
});

Then('the pane reads {string}', async ({ page }, subject) => {
  await expect(visible(page).getByTestId('reading-pane').getByTestId('message-subject')).toHaveText(
    subject,
  );
});

Then('the Drafts pane invites me to pick one', async ({ page }) => {
  await expect(visible(page).getByTestId('drafts-pane-empty')).toBeVisible();
});

Then(
  'that draft sits beside the Drafts list, addressed to {string}',
  async ({ page }, to: string) => {
    await expect(visible(page).getByTestId('compose-pane')).toBeVisible();
    // The list it was opened from is still there: writing never costs the
    // reader the list they were in.
    await expect(visible(page).getByTestId('drafts-list')).toBeVisible();
    await expect(visible(page).getByTestId('compose-field-To')).toHaveAttribute('data-value', to);
  },
);

Then('its row reads as open', async ({ page }) => {
  await expect(visible(page).getByTestId('draft-row').first()).toHaveClass(/row--selected/);
});
