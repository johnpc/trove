import { createBdd } from 'playwright-bdd';
import { expect } from '@playwright/test';
import { visible } from './visible';

const { When, Then } = createBdd();

/** A PKCE S256 challenge is 43 base64url characters; any such string serves
 * the page (the verifier is the client's business). */
const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const CALLBACK = 'http://localhost:9/callback';

const connectUrl = (redirect: string) =>
  `/connect/mcp?client_id=test-client&response_type=code&redirect_uri=${encodeURIComponent(redirect)}` +
  `&state=abc123&code_challenge=${CHALLENGE}&code_challenge_method=S256`;

When('an app asks to connect to my Trove', async ({ page }) => {
  // The callback has no server behind it: answer it here so the landing can be seen.
  await page.route(`${CALLBACK}**`, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<h1 id="landed">landed</h1>' }),
  );
  await page.goto(connectUrl(CALLBACK));
});

When('an app asks to connect with a redirect to {string}', async ({ page }, redirect) => {
  await page.goto(connectUrl(redirect));
});

Then('the connect page asks me to let {string} use my mail', async ({ page }, who) => {
  await expect(visible(page).getByTestId('connect-mcp')).toContainText(
    `Let ${who} use your Trove mail?`,
  );
  await expect(visible(page).getByTestId('connect-account')).not.toBeEmpty();
});

When('I approve the connection', async ({ page }) => {
  await visible(page).getByTestId('connect-approve').click();
});

When('I decline the connection', async ({ page }) => {
  await visible(page).getByTestId('connect-refuse').click();
});

Then('I am sent back to the app with a code', async ({ page }) => {
  await page.waitForURL((u) => u.toString().startsWith(CALLBACK), { timeout: 15000 });
  const u = new URL(page.url());
  expect(u.searchParams.get('code')).toMatch(/^fake-code-/);
  expect(u.searchParams.get('state')).toBe('abc123');
});

Then('the connect page says {string}', async ({ page }, text) => {
  await expect(visible(page).getByTestId('connect-mcp')).toContainText(text);
});
