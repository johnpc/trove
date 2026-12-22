import type { IncomingMessage } from './incoming';
import type { MessagePlace } from './places';
import type { FoundRow, Hit } from './searchHits';

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
/** The reads the collector makes; the data client has them, tests fake them. */
export interface CollectClient {
  models: {
    Message: {
      listMessageByExternalId(
        key: { externalId: string },
        opts: { limit: number },
      ): Reply<FoundRow[]>;
      get(key: { id: string }): Reply<FoundRow | null>;
    };
  };
}

export interface CollectDeps {
  /** Write the message as a row of this mailbox, placed where the provider has it. */
  importOne(m: IncomingMessage, place: MessagePlace): Promise<string | null>;
  /** Milliseconds of budget left; none, and the rest of the hits are left for next time. */
  left(): number;
  /** Rows to hand back at most, and how many of them may be new imports. */
  max: number;
  maxImports: number;
}

/** The row Trove already holds for a provider's id, in this mailbox (the
 * external-id index is global; two mailboxes could share a Message-ID). */
async function existing(client: CollectClient, mailboxId: string, externalId: string) {
  const page = await client.models.Message.listMessageByExternalId({ externalId }, { limit: 10 });
  return page.data.find((r) => r.mailboxId === mailboxId) ?? null;
}

/** Hits → rows. A hit Trove holds costs one index read; one it does not is read
 * whole from the provider and written, so a page of unknown mail is paced by
 * `maxImports` and the time budget. Newest first in, so what the budget cuts
 * is the oldest. */
export async function collectHits(
  client: CollectClient,
  mailboxId: string,
  hits: Hit[],
  deps: CollectDeps,
): Promise<FoundRow[]> {
  const rows: FoundRow[] = [];
  let imported = 0;
  for (const hit of hits) {
    if (rows.length >= deps.max || deps.left() <= 0) break;
    const have = await existing(client, mailboxId, hit.externalId);
    if (have) {
      rows.push(have);
      continue;
    }
    if (imported >= deps.maxImports) continue;
    const { message, place } = await hit.load();
    const id = await deps.importOne(message, place);
    imported += 1;
    const row = id ? (await client.models.Message.get({ id })).data : null;
    if (row) rows.push(row);
  }
  return rows;
}
