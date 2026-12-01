import { createBdd } from 'playwright-bdd';

const { Before } = createBdd();

/** Every scenario starts from the seeded inbox. Without this, a scenario that
 * archived a row left the next one (and its own retries) a different world. */
Before(async () => {
  if (!process.env.E2E_FAKE) return;
  const port = process.env.E2E_FAKE_PORT ?? '8097';
  await fetch(`http://127.0.0.1:${port}/__reset`, { method: 'POST' });
});
