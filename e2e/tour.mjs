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
  desktop: { viewport: { width: 1440, height: 900 } },
};

rmSync(OUT, { recursive: true, force: true });
const browser = await chromium.launch();

for (const [name, device] of Object.entries(VIEWPORTS)) {
  const dir = `${OUT}/${name}`;
  mkdirSync(dir, { recursive: true });
  await fetch(`http://127.0.0.1:${FAKE}/__reset`, { method: 'POST' }).catch(() => {});
  const ctx = await browser.newContext({ ...device, recordVideo: { dir, size: device.viewport } });
  const page = await ctx.newPage();
  // Ionic keeps the previous page mounted (hidden): always act on the visible one,
  // and never shoot mid-transition — wait until no page is still animating in.
  const vis = () => page.locator('.ion-page:not(.ion-page-hidden):not(.ion-page-invisible)').last();
  const settled = async () => {
    // Ionic starts its page transition a frame or two after the element lands:
    // give it time to begin, then wait for every animation to finish.
    await page.waitForTimeout(150);
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('div.ion-page')].every(
          (el) => el.getAnimations().length === 0,
        ),
      null,
      { timeout: 10_000 },
    );
    await page.waitForTimeout(200);
  };
  let n = 0;
  const shot = async (label) => {
    await settled();
    await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${label}.png` });
  };

  await page.goto(`${BASE}/`);
  await page.getByTestId('welcome').waitFor();
  await shot('welcome');
  await page.getByTestId('welcome-signin').click();
  await page.getByLabel('Email').fill(USER.email);
  await page.getByLabel('Password').fill(USER.password);
  await shot('signin-filled');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(/\/inbox$/);
  await vis().getByTestId('message-row').first().waitFor();
  await shot('inbox-fresh');
  // Nothing is read until the person shows up: a nudge of the wheel.
  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 1);
  await vis().getByTestId('sweep-count').waitFor({ timeout: 15000 });
  await page.waitForTimeout(400);
  await shot('inbox-read-dimmed');

  // Mid-swipe: hold the handle halfway so the green progress + label fade are visible.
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
  await page.waitForTimeout(600);
  await shot('after-undo');

  // ion-item only follows routerLink once hydrated; never click a row before that.
  await vis().locator('ion-item.hydrated').first().waitFor();
  await vis().getByTestId('row-subject').getByText('Thanksgiving photos').first().click();
  await vis().getByTestId('message-detail').waitFor();
  await shot('message-detail');
  await page.goBack();
  await vis().getByTestId('tab-kept').click();
  await page.waitForURL(/\/kept$/);
  await page.waitForTimeout(400);
  await shot('trove-tab');
  await vis().getByTestId('tab-you').click();
  await page.waitForURL(/\/settings$/);
  await vis().getByTestId('mailbox-row').first().waitFor();
  await shot('settings-light');
  await vis().getByTestId('theme-dark').click();
  await page.waitForTimeout(300);
  await shot('settings-dark');
  await vis().getByTestId('tab-mail').click();
  await page.waitForURL(/\/inbox$/);
  await page.waitForTimeout(400);
  await shot('inbox-dark');
  // Each viewport gets a fresh browser context, so the theme choice does not leak.
  await ctx.close();
  console.log(`${name}: ${n} screenshots + video in ${dir}`);
}
await browser.close();
