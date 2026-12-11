import { expect, type Locator, type Page } from '@playwright/test';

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

/** A button of the open sheet, tapped once the sheet has finished sliding in: a
 * tap mid-slide lands where the button WILL be, i.e. on the backdrop, which
 * dismisses the sheet without running anything (seen on a slow CI runner). */
export async function sheetButton(page: Page, name: string) {
  await openSheet(page).waitFor();
  await page.waitForFunction(() => {
    const sheet = document.querySelector('ion-action-sheet:not(.overlay-hidden)');
    return (
      !!sheet && sheet.getAnimations({ subtree: true }).every((a) => a.playState !== 'running')
    );
  });
  await openSheet(page).getByRole('button', { name, exact: true }).click();
}

/** The phone's message page has Apple Mail's bar: Reply, Reply All, Forward,
 * Mark as Unread and Keep sit in ONE sheet behind the reply arrow. A wide screen
 * gives each its own button. Tap whichever this screen shows. */
export async function secondary(page: Page, testId: string, sheetLabel: string) {
  const bar = visible(page).locator('.phone-bar');
  if (!(await bar.isVisible())) return visible(page).getByTestId(testId).click();
  await visible(page).getByTestId('detail-reply').click();
  await sheetButton(page, sheetLabel);
  await expect(openSheet(page)).toHaveCount(0);
}

/** Wait until the page at `selector` is on top and nothing is still animating.
 * Ionic slides pages for ~500 ms; the entering page starts out
 * `ion-page-invisible`, so "one visible page" alone is true before the slide
 * begins. A locator pinned mid-transition lands on the outgoing page, or
 * measures a row that is still moving. A page left `ion-page-invisible` for good
 * (the "/" shell behind a redirect) is inert and ignored. */
export async function settled(page: Page, selector = 'div.ion-page') {
  await page.waitForFunction(
    (sel) => {
      const shown = [...document.querySelectorAll('div.ion-page')].filter(
        (el) =>
          !el.classList.contains('ion-page-hidden') && !el.classList.contains('ion-page-invisible'),
      );
      return (
        shown.length === 1 &&
        shown[0].matches(sel) &&
        // Only transitions count; a looping decoration never ends.
        shown[0]
          .getAnimations({ subtree: true })
          .every((a) => a.effect?.getTiming().iterations === Infinity)
      );
    },
    selector,
    { timeout: 10_000 },
  );
}

/** Mark the page on top so a later `settled(page, ARRIVED)` means "a different
 * page is on top now": the way to wait out a transition whose destination has
 * no class of its own. */
async function leaving(page: Page) {
  await page.evaluate(() => {
    document
      .querySelectorAll('[data-e2e-prev]')
      .forEach((el) => el.removeAttribute('data-e2e-prev'));
    const shown = [...document.querySelectorAll('div.ion-page')].filter(
      (el) =>
        !el.classList.contains('ion-page-hidden') && !el.classList.contains('ion-page-invisible'),
    );
    shown.at(-1)?.setAttribute('data-e2e-prev', '');
  });
}
const ARRIVED = 'div.ion-page:not([data-e2e-prev])';

/** From wherever sign-in landed to the inbox. A phone lands on Mailboxes
 * (Apple Mail's first screen); every scenario starts in the inbox. */
export async function landInInbox(page: Page) {
  await expect(page).toHaveURL(/\/(inbox|mailboxes)$/, { timeout: 30_000 });
  if (/\/mailboxes$/.test(page.url())) {
    await settled(page, '.mailboxes-page');
    await visible(page).locator('ion-item.hydrated').first().waitFor();
    await visible(page).getByTestId('tab-mail').click();
    await expect(page).toHaveURL(/\/inbox$/);
  }
  await settled(page, '.inbox-page');
  // An inbox with nothing in it (an account just emptied) has no row to wait for.
  await visible(page).locator('ion-item.hydrated, [data-testid=load-empty]').first().waitFor();
}

/** Drag a row sideways part way to reveal its sliding option, then tap that
 * option. 'right' reveals Keep / Restore, 'left' reveals Archive. The drag is
 * short of a full swipe (which would act on its own: see fullSwipeRow). */
export async function swipeRow(page: Page, item: Locator, dir: 'left' | 'right', optionId: string) {
  await settled(page);
  const box = await item.boundingBox();
  if (!box) throw new Error('row not on screen');
  const y = box.y + box.height / 2;
  // A drag that begins within 50 px of the left edge is Ionic's swipe-to-go-back
  // (iOS mode), not the row's: start a rightward swipe well inside the row.
  const reveal = 130;
  const [from, to] =
    dir === 'left'
      ? [box.x + box.width - 20, box.x + box.width - 20 - reveal]
      : [box.x + 80, box.x + 80 + reveal];
  const open = new RegExp(`item-sliding-active-options-${dir === 'left' ? 'end' : 'start'}`);
  // Ionic's gesture needs real frames between the pointer events; under load
  // (a recording context, a busy CI runner) one drag can land as a tap. Drag
  // until the options are open — the same thing a thumb does.
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.mouse.move(from, y);
    await page.mouse.down();
    await page.mouse.move(to, y, { steps: 12 });
    await page.mouse.up();
    if (await item.evaluate((el, re) => new RegExp(re).test(el.className), open.source)) break;
    await page.waitForTimeout(250);
  }
  await expect(item).toHaveClass(open);
  await item.getByTestId(optionId).click();
}

/** Swipe a row all the way across: its edge action (Keep / Archive) happens on
 * release, no tap, and the row is left closed. */
export async function fullSwipeRow(page: Page, item: Locator, dir: 'left' | 'right') {
  await settled(page);
  const box = await item.boundingBox();
  if (!box) throw new Error('row not on screen');
  const y = box.y + box.height / 2;
  const [from, to] =
    dir === 'left' ? [box.x + box.width - 10, box.x + 10] : [box.x + 60, box.x + box.width - 10];
  await page.mouse.move(from, y);
  await page.mouse.down();
  await page.mouse.move(to, y, { steps: 20 });
  await page.mouse.up();
}

/** A phone row carries no buttons (Mail's does not): Keep and Restore are the
 * swipe to the right. Elsewhere each is a button on the row. */
export async function rowAction(page: Page, item: Locator, buttonId: string, optionId: string) {
  // The row shows its button where there is room; a phone, or a 320px list
  // beside a pane, keeps the swipe instead.
  const button = item.getByTestId(buttonId);
  if (!isPhone(page) && (await button.isVisible())) return button.click();
  await swipeRow(page, item, 'right', optionId);
}

/** Below the sidebar breakpoint (768 px): the phone layout. */
export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1024) < 768;

/** Go somewhere the sidebar lists. A phone has no sidebar: its first screen,
 * Mailboxes, holds the same destinations (Apple Mail's shape). */
export async function navigate(page: Page, sideId: string, phoneId: string) {
  const side = page.getByTestId(sideId);
  if (await side.isVisible()) {
    await leaving(page);
    await side.click();
    return settled(page, ARRIVED);
  }
  await page.goto('/mailboxes');
  await page.getByTestId('mailboxes-screen').waitFor();
  await settled(page, '.mailboxes-page');
  await visible(page).locator('ion-item.hydrated').first().waitFor();
  await leaving(page);
  await visible(page).getByTestId(phoneId).click();
  await settled(page, ARRIVED);
}
