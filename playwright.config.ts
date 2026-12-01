import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

/**
 * Load .env.local (gitignored) for local runs so TEST_USERNAME / TEST_PASSWORD
 * are available without a dependency. In CI these come from GitHub secrets.
 */
if (existsSync('.env.local')) {
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
}

/**
 * Acceptance tests are Gherkin .feature files in e2e/features/ with step
 * definitions in e2e/steps/. playwright-bdd compiles them into Playwright specs
 * under .features-gen/ at run time.
 */
/**
 * E2E_FAKE=1 runs the suite against the loopback fake backend (e2e/fake): no AWS,
 * deterministic data, and a fixed test account. The default (no flag) targets the
 * developer's own Amplify sandbox via amplify_outputs.json + .env.local.
 */
const FAKE = !!process.env.E2E_FAKE;
const FAKE_PORT = process.env.E2E_FAKE_PORT ?? '8097';
// A second checkout (a worktree) runs its own app beside the first one's.
const PORT = process.env.E2E_PORT ?? '5173';
if (FAKE) {
  process.env.TEST_USERNAME ??= 'e2e@trove.fake';
  process.env.TEST_PASSWORD ??= 'Trove-fake-password-1!';
}

const testDir = defineBddConfig({
  features: 'e2e/features/**/*.feature',
  steps: 'e2e/steps/**/*.ts',
});

export default defineConfig({
  testDir,
  // Every scenario signs in as the ONE seeded test account and mutates its
  // inbox (archive / undo). Run them one at a time so scenarios never race on
  // shared state; a small suite keeps this cheap.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    // SLOWMO=<ms> launches a visible, slowed browser so a human can watch.
    launchOptions: { slowMo: Number(process.env.SLOWMO) || 0 },
    // VIDEO=1 records a .webm per test under test-results/ for PR demo artifacts.
    video: process.env.VIDEO ? 'on' : 'off',
  },
  // Phones run every scenario but the wide-screen ones; the desktop project runs
  // only those (tagged @desktop): the split layout, the reading pane, the draft
  // beside the list. One shared account, so still one worker.
  projects: [
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] }, grepInvert: /@desktop/ },
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      grep: /@desktop/,
    },
  ],
  webServer: [
    ...(FAKE
      ? [
          {
            command: `E2E_FAKE_PORT=${FAKE_PORT} npx tsx e2e/fake/server.ts`,
            url: `http://127.0.0.1:${FAKE_PORT}/health`,
            // Never adopt a stranger on this port: the suite must talk to ITS fake.
            reuseExistingServer: false,
            timeout: 60_000,
          },
        ]
      : []),
    {
      command: `npm run dev -- --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: FAKE ? { E2E_FAKE: '1' } : {},
    },
  ],
});
