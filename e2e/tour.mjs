#!/usr/bin/env node
/**
 * UX evidence tour: drives the REAL app (against the fake backend) through every
 * screen at phone / tablet / desktop sizes, in light and dark, and records the
 * multiswipe as video. Output: review-evidence/<viewport>/NN-<screen>.png + .webm.
 *
 *   npm run fake:server &  E2E_FAKE=1 npx vite --port 5173 &  node e2e/tour.mjs
 * Env: TOUR_BASE (default http://localhost:5173), TOUR_OUT (default review-evidence)
 */
import { chromium, devices } from '@playwright/test';
import { mkdirSync, rmSync } from 'node:fs';

const BASE = process.env.TOUR_BASE ?? 'http://localhost:5173';
const OUT = process.env.TOUR_OUT ?? 'review-evidence';
const FAKE = process.env.E2E_FAKE_PORT ?? '8097';
const USER = { email: 'e2e@trove.fake', password: 'Trove-fake-password-1!' };
const VIEWPORTS = {
  'iphone-15': { ...devices['iPhone 15'] },
  'ipad-mini': { ...devices['iPad Mini'] },
  'ipad-landscape': { ...devices['iPad Mini landscape'] },
  desktop: { viewport: { width: 1440, height: 900 } },
};

rmSync(OUT, { recursive: true, force: true });
const browser = await chromium.launch();

/**
 * One pass through every screen. `shot(label)` is a no-op in the recording
 * pass: Playwright screenshots taken while a context records video can show a
 * stale strip of the previous frame, so stills and video come from separate
 * contexts.
 */
async function flow(page, shot) {
  // Ionic keeps the previous page mounted (hidden): always act on the visible one,
  // and never shoot mid-transition — wait until no page is still animating in.
  const vis = () => page.locator('.ion-page:not(.ion-page-hidden):not(.ion-page-invisible)').last();
  // Wide screens navigate with the sidebar. A phone has none: its first screen
  // is Mailboxes (Apple Mail's shape), which holds the same destinations.
  const phone = () => page.viewportSize().width < 768;
  // Below the reading pane (768px) a message has Mail's bottom bar, whose Reply
  // is a sheet; a tablet with a sidebar has it too, so ask the screen, not the width.
  const hasBar = () => vis().locator('.phone-bar').isVisible();
  async function nav(side, phoneId, label) {
    if (!phone()) return arrive(page, () => vis().getByTestId(`side-${side}`).click());
    // Back to Mailboxes the way a thumb goes: "‹" until it is on screen. (A page
    // load would do, but it empties the session's seen set — false evidence.)
    // "/" and "/mailboxes" both mount this screen: ask for the one on screen.
    const mailboxes = page.locator(
      '.ion-page.mailboxes-page:not(.ion-page-hidden):not(.ion-page-invisible)',
    );
    for (let i = 0; i < 3 && (await mailboxes.count()) === 0; i++) {
      await arrive(page, () => vis().locator('ion-back-button').first().click());
    }
    await mailboxes.first().waitFor();
    await settled(page);
    await vis().locator('ion-item.hydrated').first().waitFor();
    if (label) await shot(label);
    await arrive(page, () => vis().getByTestId(phoneId).click());
  }
  await page.goto(`${BASE}/`);
  await page.getByTestId('welcome').waitFor();
  await shot('welcome');
  await page.getByTestId('welcome-signin').click();
  await page.getByLabel('Email').fill(USER.email);
  await page.getByLabel('Password').fill(USER.password);
  await shot('signin-filled');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(/\/(inbox|mailboxes)$/);
  if (phone()) {
    // Apple Mail's first screen: every mailbox, the Archive, the folders.
    await vis().locator('ion-item.hydrated').first().waitFor();
    await page.waitForTimeout(300);
    await shot('mailboxes');
    await vis().getByTestId('tab-mail').click();
    await page.waitForURL(/\/inbox$/);
  }
  await vis().getByTestId('message-row').first().waitFor();
  await shot('inbox-fresh');

  // Mail's Edit: two rows chosen, the count in the title, the verbs below.
  await vis().getByTestId('select-edit').click();
  await vis().getByTestId('select-done').waitFor();
  const picks = vis().getByTestId('message-row');
  await picks.nth(2).click();
  await picks.nth(3).click();
  await page.waitForTimeout(250);
  await shot('inbox-selecting');
  await vis().getByTestId('select-done').click();
  await vis().getByTestId('select-edit').waitFor();

  // Search resolves: the words narrow the list, and say what they find in the
  // Archive. (Three review rounds called search "decorative" for want of this.)
  const search = vis().getByTestId('inbox-search');
  if (!(await search.isVisible())) await vis().getByTestId('list-search').click();
  await vis().getByTestId('inbox-search').locator('input').fill('roadmap');
  await page.waitForTimeout(500);
  await shot('inbox-search');
  await vis().getByTestId('inbox-search').locator('input').fill('');
  await page.waitForTimeout(400);

  // Nothing is read until the person shows up: a nudge of the wheel.
  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 1);
  await vis().getByTestId('sweep-count').waitFor({ timeout: 15000 });
  await page.waitForTimeout(400);
  await shot('inbox-read-dimmed');

  // Mid-swipe: hold the handle halfway so the progress fill + label are visible.
  const h = await vis().getByTestId('sweep-handle').boundingBox();
  const t = await vis().getByTestId('sweep-fab').boundingBox();
  const [x, y] = [h.x + h.width / 2, h.y + h.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + t.width * 0.45, y, { steps: 10 });
  await shot('sweep-mid-drag');
  await page.mouse.move(x + t.width, y, { steps: 10 });
  await page.mouse.up();
  await page.getByTestId('app-toast').waitFor();
  await shot('after-sweep-undo-toast');
  await page.getByTestId('app-toast-action').click();
  await page.getByTestId('app-toast').getByText('Restored').waitFor();
  await page.waitForTimeout(400);
  await shot('after-undo');

  // One row swiped away, then the Archive view holding it, then Restore.
  await vis().locator('ion-item.hydrated').first().waitFor();
  const item = vis().getByTestId('message-row').first();
  const box = await item.boundingBox();
  await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + box.height / 2, { steps: 12 });
  await page.mouse.up();
  await shot('row-swiped');
  await item.getByTestId('row-archive-option').click();
  await page.getByTestId('app-toast').waitFor();
  await nav('archive', 'mailboxes-archive');
  await vis().getByTestId('screen-title').filter({ hasText: 'Archive' }).waitFor();
  await vis().locator('ion-item.hydrated').first().waitFor();
  await shot('archive');
  const restore = vis().getByTestId('row-restore').first();
  if (!(await restore.isVisible())) {
    // A phone row (and a 320px tablet list) carries no button: Restore is the
    // swipe to the right (a drag from the left edge would be Ionic's
    // swipe-back, so start inside the row).
    const first = vis().getByTestId('message-row').first();
    await swipeOpen(page, first, 'start');
    await shot('archive-row-swiped-right');
    await first.getByTestId('row-restore-option').click();
  } else await restore.click();
  await page.waitForTimeout(400);
  await shot('archive-restored');
  await nav('inbox', 'tab-mail');
  await vis()
    .getByTestId('screen-title')
    .filter({ hasText: /^(All Inboxes|Inbox)$/ })
    .waitFor();

  // ion-item only follows routerLink once hydrated; never click a row before that.
  await vis().locator('ion-item.hydrated').first().waitFor();
  await vis().getByTestId('row-subject').getByText('Thanksgiving photos').first().click();
  await vis().getByTestId('message-detail').waitFor();
  await toastGone(page);
  await shot('message-detail');
  // The phone's bar is Apple Mail's: Reply opens a sheet (Reply / Forward /
  // Mark as Unread / Keep); shoot it, it is a screen. Then the draft.
  await vis().getByTestId('detail-reply').click();
  if (await hasBar()) {
    await page.waitForTimeout(400);
    await shot('message-reply-sheet');
    await page
      .locator('ion-action-sheet:not(.overlay-hidden)')
      .getByRole('button', { name: 'Reply', exact: true })
      .click();
  }
  await vis().getByTestId('compose-body').waitFor();
  await page.waitForTimeout(300);
  await shot('compose-reply');
  // A file on the draft (the fake keeps the bytes in memory), then the draft
  // put down with Save Draft and found again in Drafts.
  await vis()
    .getByTestId('compose-file-input')
    .setInputFiles({
      name: 'route-map.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.alloc(2048),
    });
  await vis().getByTestId('draft-file').waitFor();
  await vis().getByTestId('compose-body').fill('Thank you! Framing the one with the dog.');
  await page.waitForTimeout(250);
  await shot('compose-attached');
  await vis().getByTestId('compose-cancel').click();
  await page.locator('ion-alert').getByRole('button', { name: 'Save Draft' }).click();
  await settled(page);
  await nav('drafts', 'mailboxes-drafts');
  await vis().getByTestId('draft-row').waitFor();
  await page.waitForTimeout(250);
  await shot('drafts');
  await vis().getByTestId('draft-delete').click();
  await vis().getByTestId('drafts-empty').waitFor();
  await nav('inbox', 'tab-mail');
  await vis().locator('ion-item.hydrated').first().waitFor();

  // A thread with others on it: who got it, and Reply all with them in Cc.
  await vis().locator('ion-item.hydrated').first().waitFor();
  await vis().getByTestId('row-subject').getByText('Q1 roadmap review').first().click();
  await vis().getByTestId('message-detail').waitFor();
  if (await hasBar()) {
    // Apple Mail's "To: me ›": a tap unfolds From / To / Cc.
    await vis().getByTestId('message-details-toggle').click();
    await vis().getByTestId('message-details').waitFor();
  } else await vis().getByTestId('message-recipients').waitFor();
  await page.waitForTimeout(200);
  await shot('message-recipients');
  // Reply All: its own button beside a sidebar, a line of the phone's sheet.
  if (await hasBar()) {
    await vis().getByTestId('detail-reply').click();
    await page
      .locator('ion-action-sheet:not(.overlay-hidden)')
      .getByRole('button', { name: 'Reply All', exact: true })
      .click();
  } else await vis().getByTestId('detail-reply-all').click();
  await vis().getByTestId('compose-body').waitFor();
  await page.waitForTimeout(300);
  await shot('compose-reply-all');
  await page.goBack();
  await vis().getByTestId('message-detail').waitFor();
  await page.goBack();

  // A message the sender wrote in HTML, images and all.
  await vis().locator('ion-item.hydrated').first().waitFor();
  await vis()
    .getByTestId('row-subject')
    .getByText('Last chance: 40% off everything ends tonight')
    .first()
    .click();
  await vis().getByTestId('message-body').locator('img').first().waitFor();
  await page.waitForTimeout(400);
  await shot('message-html');
  await page.goBack();

  await nav('you', 'tab-you');
  await page.waitForURL(/\/settings$/);
  await vis().getByTestId('mailbox-row').first().waitFor();
  await shot('settings-light');
  // One mailbox and its clean-up, with a cutoff that takes some seeded mail.
  await vis().locator('ion-item.hydrated').first().waitFor();
  await vis().getByTestId('mailbox-row').first().click();
  await vis().getByTestId('nuke-panel').waitFor();
  await vis().getByTestId('nuke-preset-day').click();
  await page.waitForTimeout(300);
  await shot('mailbox-cleanup');
  // The mailbox's folders, and one folder's list (empty until something is filed).
  await vis().getByTestId('folder-row').first().click();
  await vis().getByTestId('screen-title').filter({ hasText: 'Receipts' }).waitFor();
  await page.waitForTimeout(400);
  await shot('folder-receipts');
  await page.goBack();
  await vis().getByTestId('nuke-panel').waitFor();
  await page.goBack();
  await page.waitForURL(/\/settings$/);
  await vis().getByTestId('mailbox-row').first().waitFor();
  await vis().getByTestId('theme-dark').click();
  await page.waitForTimeout(300);
  await shot('settings-dark');
  await nav('inbox', 'tab-mail', 'mailboxes-dark');
  await page.waitForURL(/\/inbox$/);
  await page.waitForTimeout(400);
  await shot('inbox-dark');
  // The dark set used to stop at settings + inbox, so a reviewer could not
  // judge the reading pane, a message or a draft in dark at all.
  await vis().getByTestId('row-subject').first().click();
  await vis().getByTestId('message-detail').waitFor();
  // Mid-slide, the header still carried the leaving page's cloned buttons.
  await settled(page);
  await shot('message-dark');
  await vis().getByTestId('detail-reply').click();
  if (await hasBar())
    await page
      .locator('ion-action-sheet:not(.overlay-hidden)')
      .getByRole('button', { name: 'Reply', exact: true })
      .click();
  await vis().getByTestId('compose-body').waitFor();
  await page.waitForTimeout(300);
  await shot('compose-dark');
}

const shownPages = () =>
  [...document.querySelectorAll('div.ion-page')].filter(
    (el) =>
      !el.classList.contains('ion-page-hidden') && !el.classList.contains('ion-page-invisible'),
  );

/** Run `go` (a tap that changes page) and wait until a DIFFERENT page is the one
 * on screen and its slide has ended. Without this the recording pass — which
 * takes no stills, so never pauses — measured rows that were still moving. */
async function arrive(page, go) {
  await page.evaluate((shown) => {
    document
      .querySelectorAll('[data-tour-prev]')
      .forEach((el) => el.removeAttribute('data-tour-prev'));
    new Function(`return (${shown})()`)().at(-1)?.setAttribute('data-tour-prev', '');
  }, shownPages.toString());
  await go();
  await page.waitForFunction(
    (shown) => {
      const pages = new Function(`return (${shown})()`)();
      return (
        pages.length === 1 &&
        !pages[0].hasAttribute('data-tour-prev') &&
        pages[0]
          .getAnimations({ subtree: true })
          .every((a) => a.effect?.getTiming().iterations === Infinity)
      );
    },
    shownPages.toString(),
    { timeout: 10_000 },
  );
}

/** Drag a row until its sliding options on `side` are open. Ionic's gesture
 * needs real frames between the pointer events; under load (a recording
 * context) one drag can land as a tap, so drag again — as a thumb would. A drag
 * from within 50 px of the left edge is the swipe-back gesture, so a rightward
 * swipe starts well inside the row. */
async function swipeOpen(page, item, side) {
  await settled(page);
  const b = await item.boundingBox();
  const y = b.y + b.height / 2;
  const [from, to] =
    side === 'end' ? [b.x + b.width - 20, b.x + 40] : [b.x + 80, b.x + b.width - 40];
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.mouse.move(from, y);
    await page.mouse.down();
    await page.mouse.move(to, y, { steps: 12 });
    await page.mouse.up();
    if (
      await item.evaluate(
        (el, s) => el.classList.contains(`item-sliding-active-options-${s}`),
        side,
      )
    )
      return;
    await page.waitForTimeout(250);
  }
  throw new Error(`row options (${side}) did not open after 3 swipes`);
}

/** Let a toast expire before the next still: one left over from two screens
 * ago reads as a bug in the evidence (it is not — see state/toast.ts). */
async function toastGone(page) {
  await page
    .locator('.tv-toast')
    .first()
    .waitFor({ state: 'detached', timeout: 8000 })
    .catch(() => undefined);
}

/** Wait until no Ionic page is still animating in, then a beat. */
async function settled(page) {
  await page.waitForTimeout(150);
  await page.waitForFunction(
    () =>
      document.querySelectorAll('div.ion-page:not(.ion-page-hidden):not(.ion-page-invisible)')
        .length === 1 &&
      [...document.querySelectorAll('div.ion-page')].every(
        (el) => el.getAnimations({ subtree: true }).length === 0,
      ),
    null,
    { timeout: 10_000 },
  );
  await page.waitForTimeout(200);
}

/**
 * One still. The clip is the whole viewport on purpose: a plain full-viewport
 * capture in a mobile-emulated context can stitch a STALE tile into the frame —
 * on the iPad Mini folder screen it drew a second search field clipped to the
 * bottom edge that exists nowhere in the DOM (chased twice by UI reviewers,
 * Nov 30). Asking for an explicit clip takes the fresh-composite path.
 */
async function shoot(page, path) {
  const { width, height } = page.viewportSize();
  await page.screenshot({ path, clip: { x: 0, y: 0, width, height } });
}

for (const [name, device] of Object.entries(VIEWPORTS)) {
  const dir = `${OUT}/${name}`;
  mkdirSync(dir, { recursive: true });

  // Pass 1: stills, from a context that is NOT recording.
  await fetch(`http://127.0.0.1:${FAKE}/__reset`, { method: 'POST' }).catch(() => {});
  const stills = await browser.newContext({ ...device });
  const page = await stills.newPage();
  let n = 0;
  await flow(page, async (label) => {
    await settled(page);
    await shoot(page, `${dir}/${String(++n).padStart(2, '0')}-${label}.png`);
  });
  await stills.close();

  // Pass 2: the same flow recorded as video, no stills.
  await fetch(`http://127.0.0.1:${FAKE}/__reset`, { method: 'POST' }).catch(() => {});
  const video = await browser.newContext({
    ...device,
    recordVideo: { dir, size: device.viewport },
  });
  await flow(await video.newPage(), async () => {});
  await video.close();
  console.log(`${name}: ${n} screenshots + video in ${dir}`);
}
await browser.close();
