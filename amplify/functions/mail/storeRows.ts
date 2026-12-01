import { fail, type Client } from './data';
import type { MessageRow } from './types';

/** The provider-side bookkeeping fields a sync writes on a Message. */
export type RemotePatch = Partial<{
  kept: boolean;
  archivedAt: string | null;
  remoteArchived: boolean;
  read: boolean;
  remoteRead: boolean;
  remoteFolder: string | null;
  folder: string | null;
  attachments: string;
}>;

/** The same patch on each row, one update at a time. */
export async function patchEach(client: Client, ids: string[], patch: RemotePatch) {
  for (const id of ids) fail((await client.models.Message.update({ id, ...patch })).errors);
}

export const toRow = (m: {
  id: string;
  externalId?: string | null;
  archivedAt?: string | null;
  remoteArchived?: boolean | null;
  read?: boolean | null;
  remoteRead?: boolean | null;
  folder?: string | null;
  remoteFolder?: string | null;
  kept?: boolean | null;
  createdAt?: string | null;
  attachments?: string | null;
}): MessageRow => ({
  id: m.id,
  externalId: m.externalId ?? null,
  archivedAt: m.archivedAt ?? null,
  remoteArchived: m.remoteArchived ?? null,
  read: m.read ?? null,
  remoteRead: m.remoteRead ?? null,
  folder: m.folder ?? null,
  remoteFolder: m.remoteFolder ?? null,
  kept: m.kept ?? null,
  createdAt: m.createdAt ?? null,
  attachments: m.attachments ?? null,
});
