import { allPages, fail, type Client } from './data';
import type { DevicePrefs, NotifyMode, UnreadCounts } from './pushPlan';

const PAGE = { limit: 500 } as const;

export interface DeviceRow extends DevicePrefs {
  id: string;
  token: string;
}

const mode = (v: string | null | undefined, fallback: NotifyMode): NotifyMode =>
  v === 'KEEPS' || v === 'ALL' || v === 'OFF' ? v : fallback;

/** Every phone this person registered, with what each asked for. */
export async function devicesOf(client: Client, owner: string): Promise<DeviceRow[]> {
  const filter = { owner: { eq: owner } };
  const rows = await allPages(
    () => client.models.PushDevice.list({ filter, ...PAGE }),
    (nextToken) => client.models.PushDevice.list({ filter, ...PAGE, nextToken }),
  );
  return rows.map((r) => ({
    id: r.id,
    token: r.token,
    // A row from before a choice was made reads as the default: keeps only.
    notify: mode(r.notify, 'KEEPS'),
    badge: mode(r.badge, 'KEEPS'),
  }));
}

/** Apple says the token is gone (the app was deleted, the device wiped). */
export async function forgetDevice(client: Client, id: string): Promise<void> {
  fail((await client.models.PushDevice.delete({ id })).errors);
}

/** Unread mail in this person's inbox right now: what the badge shows. Archived
 * and filed mail is out of the inbox, so it does not count. */
export async function unreadCountsOf(client: Client, owner: string): Promise<UnreadCounts> {
  const boxes = await allPages(
    () => client.models.Mailbox.listMailboxByOwner({ owner }, PAGE),
    (nextToken) => client.models.Mailbox.listMailboxByOwner({ owner }, { ...PAGE, nextToken }),
  );
  const counts = { all: 0, keeps: 0 };
  for (const box of boxes) {
    const mail = await allPages(
      () => client.models.Message.listMessageByMailboxId({ mailboxId: box.id }, PAGE),
      (nextToken) =>
        client.models.Message.listMessageByMailboxId({ mailboxId: box.id }, { ...PAGE, nextToken }),
    );
    for (const m of mail) {
      if (m.read || m.archivedAt || m.folder) continue;
      counts.all += 1;
      if (m.kept) counts.keeps += 1;
    }
  }
  return counts;
}
