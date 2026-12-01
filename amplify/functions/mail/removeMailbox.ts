import { allPages, fail } from './data';
import { ownedMailbox, type OwnedLookup } from './ownedMailbox';

type Page<T> = Promise<{
  data: T[];
  nextToken?: string | null;
  errors?: readonly { message: string }[];
}>;
type ById = { id: string };
type ByMailbox = (
  key: { mailboxId: string },
  opts: { limit: number; nextToken?: string },
) => Page<ById>;
type Deletes = { delete(key: ById): Promise<{ errors?: readonly { message: string }[] }> };

/** What removing a mailbox touches: its rows in every table. */
export interface RemoveClient extends OwnedLookup<ById> {
  models: OwnedLookup<ById>['models'] & {
    Mailbox: OwnedLookup<ById>['models']['Mailbox'] & Deletes;
    Message: { listMessageByMailboxId: ByMailbox } & Deletes;
    MessageBody: Deletes;
    Folder: { listFolderByMailboxId: ByMailbox } & Deletes;
    MailboxSecret: { listMailboxSecretByMailboxId: ByMailbox } & Deletes;
  };
}

const PAGE = { limit: 200 } as const;
const rowsOf = (list: ByMailbox, mailboxId: string) =>
  allPages(
    () => list({ mailboxId }, PAGE),
    (nextToken) => list({ mailboxId }, { ...PAGE, nextToken }),
  );

/** Remove one of the caller's mailboxes from Trove: its messages (and their
 * bodies), its folders, its credentials, then the mailbox itself — in that
 * order, so a crash mid-way leaves a mailbox that can be removed again, never
 * orphan rows with no mailbox. Nothing changes at the provider. */
export async function removeMailbox(client: RemoveClient, owner: string, mailboxId: string) {
  const mine = await ownedMailbox(client, owner, mailboxId);
  if (!mine) throw new Error('Mailbox not found');
  const { Message, MessageBody, Folder, MailboxSecret, Mailbox } = client.models;
  for (const m of await rowsOf(Message.listMessageByMailboxId, mailboxId)) {
    fail((await Message.delete({ id: m.id })).errors);
    await MessageBody.delete({ id: m.id });
  }
  for (const f of await rowsOf(Folder.listFolderByMailboxId, mailboxId))
    fail((await Folder.delete({ id: f.id })).errors);
  for (const s of await rowsOf(MailboxSecret.listMailboxSecretByMailboxId, mailboxId))
    fail((await MailboxSecret.delete({ id: s.id })).errors);
  fail((await Mailbox.delete({ id: mailboxId })).errors);
  return true;
}
