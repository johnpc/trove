import { fail, type Client } from './data';
import { htmlFields } from './storedHtml';

/** The body row, written after its Message. A body the table refuses (too
 * large) is stored again without its HTML and with the text cut, so one
 * oversized message cannot wedge the mailbox; the Message row is small now and
 * never the one that fails. */
export async function putBody(
  client: Client,
  id: string,
  owner: string,
  body: string,
  bodyHtml: string | null,
) {
  const first = await client.models.MessageBody.create({
    id,
    owner,
    body,
    ...htmlFields(bodyHtml),
  });
  if (!first.errors?.length) return;
  fail(
    (
      await client.models.MessageBody.create({
        id,
        owner,
        body: body.slice(0, 50_000),
        bodyHtml: null,
        bodyHtmlPacked: null,
      })
    ).errors,
  );
}

/** Rows written before bodies had their own table still carry one. Move up to
 * `limit` of them (write the body row, then empty the Message's) so every sync
 * leaves the list reads a little lighter; idempotent and safe to repeat. */
export async function splitBodies(
  client: Client,
  rows: { id: string; owner?: string | null; body?: string | null; bodyHtml?: string | null }[],
  limit: number,
): Promise<number> {
  const carrying = rows.filter((r) => (r.body ?? '') !== '' || r.bodyHtml).slice(0, limit);
  for (const r of carrying) {
    const existing = await client.models.MessageBody.get({ id: r.id });
    if (!existing.data)
      await putBody(client, r.id, r.owner ?? '', r.body ?? '', r.bodyHtml ?? null);
    fail((await client.models.Message.update({ id: r.id, body: '', bodyHtml: null })).errors);
  }
  return carrying.length;
}

export async function deleteBodies(client: Client, ids: string[]) {
  // A row created before the body table has no body row: that is not an error.
  for (const id of ids) await client.models.MessageBody.delete({ id });
}
