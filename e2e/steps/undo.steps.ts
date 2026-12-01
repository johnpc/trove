import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { When } = createBdd();

const isRestoreWrite = (body: string | null) => (body ?? '').includes('"archivedAt":null');

/** Resolve once the server has acknowledged `n` restore writes. Attached BEFORE
 * the click so no response can slip past; this is what makes a later reload an
 * honest check of persistence rather than a race with in-flight requests. */
function restoresAcknowledged(page: Page, n: number): Promise<void> {
  return new Promise((resolve) => {
    let count = 0;
    const onResponse = (res: {
      url: () => string;
      request: () => { postData: () => string | null };
    }) => {
      if (!res.url().includes('/graphql') || !isRestoreWrite(res.request().postData())) return;
      count += 1;
      if (count >= n) {
        page.off('response', onResponse);
        resolve();
      }
    };
    page.on('response', onResponse);
  });
}

/** Undo the last archive and wait until every restored row is acknowledged. */
When('I undo', async ({ page }) => {
  const toast = page.getByTestId('app-toast');
  await expect(toast).toContainText(/Archived (\d+) message/);
  const n = Number(((await toast.textContent()) ?? '').match(/Archived (\d+) message/)?.[1] ?? 1);
  const acknowledged = restoresAcknowledged(page, n);
  await page.getByTestId('app-toast-action').click();
  await acknowledged;
});
