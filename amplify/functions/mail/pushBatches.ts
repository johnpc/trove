import type { MessageRow } from './types';

/** How many ids go to the provider at once. Gmail's batchModify takes a
 * thousand; a hundred keeps one failure cheap to repeat. */
const BATCH = 100;

/** Push in batches, recording each batch as it lands. One call for everything
 * meant a failure half way left nothing recorded, so the next pass pushed the
 * whole set again — and a set that always failed could never drain. */
export async function pushBatches(
  rows: MessageRow[],
  send: (externalIds: string[]) => Promise<void>,
  record: (messageIds: string[]) => Promise<void>,
): Promise<void> {
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    await send(batch.map((r) => r.externalId as string));
    await record(batch.map((r) => r.id));
  }
}
