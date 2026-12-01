import { useCallback } from 'react';
import { bareAddress, entriesIn, namesOn } from '../compose/addressLine';
import { useMailboxes } from '../settings/mailboxApi';
import { useFolders } from './folderApi';
import type { InboxMessage } from './triage';

/** In a Sent folder a row's first line is who received it ("To Mom"), not the
 * sender (always you). Everywhere else: null, and the row shows the sender. */
export function useAddressee(): (m: InboxMessage) => string | null {
  const folders = useFolders().data;
  const mailboxes = useMailboxes().data;
  return useCallback(
    (m) => {
      const sent = folders?.some(
        (f) => f.role === 'sent' && f.mailboxId === m.mailboxId && f.externalId === m.folder,
      );
      if (!sent || !m.folder) return null;
      const selves = (mailboxes ?? []).map((mb) => mb.address.toLowerCase());
      const others = entriesIn(m.to ?? '').filter(
        (e) => e.includes('@') && !selves.includes(bareAddress(e)),
      );
      // Everyone but you; a note to yourself says so.
      return `To ${others.length ? namesOn(others.join(', ')) : namesOn(m.to ?? '', selves) || 'nobody'}`;
    },
    [folders, mailboxes],
  );
}
