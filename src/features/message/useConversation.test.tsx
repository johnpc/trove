import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { InboxMessage } from '../inbox/triage';
import { useConversation } from './useConversation';

const msg = (id: string, over: Partial<InboxMessage> = {}) =>
  ({
    id,
    mailboxId: 'mb',
    fromAddress: 'a@x.io',
    subject: 'Hi',
    receivedAt: `2026-11-0${id.length}T00:00:00Z`,
    ...over,
  }) as InboxMessage;
const root = msg('a', { messageId: '<a@x>' });
const inboxReply = msg('bb', { references: '<a@x>' });
const archivedReply = msg('ccc', { references: '<a@x>', archivedAt: 'x' });
const sentReply = msg('dddd', { references: '<a@x>', folder: 'Sent' });

vi.mock('../inbox/inboxApi', () => ({ useInboxMessages: () => ({ data: [root, inboxReply] }) }));
vi.mock('../inbox/archiveApi', () => ({ useArchivedMessages: () => ({ data: [archivedReply] }) }));
const folderCalls = vi.hoisted(() => [] as string[][]);
vi.mock('../inbox/folderApi', () => ({
  useFolders: () => ({
    data: [
      { id: 'f1', mailboxId: 'mb', externalId: 'Sent', name: 'Sent', role: 'sent' },
      { id: 'f2', mailboxId: 'mb', externalId: 'Receipts', name: 'Receipts', role: null },
    ],
  }),
  foldersOf: (folders: { mailboxId: string }[], mailboxId: string) =>
    folders.filter((f) => f.mailboxId === mailboxId),
  useFolderMessages: (mailboxId: string, folderId: string, enabled: boolean) => {
    folderCalls.push([mailboxId, folderId, String(enabled)]);
    return { data: enabled ? [sentReply] : undefined };
  },
}));

describe('useConversation', () => {
  it('gathers the rest of the thread from the inbox, the archive and the Sent folder, oldest first', () => {
    const { result } = renderHook(() => useConversation(root));
    expect(result.current.map((m) => m.id)).toEqual(['bb', 'ccc', 'dddd']);
    expect(folderCalls[0]).toEqual(['mb', 'Sent', 'true']);
  });
});
