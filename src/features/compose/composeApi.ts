import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { KNOWN_SENDERS_KEY } from '../inbox/knownSendersApi';
import { bareAddress, entriesIn } from './addressLine';
import type { Draft } from './composeDraft';

/** Send a draft from its mailbox. Recipients become known senders at once, so
 * their replies show the "you've emailed them" keep without waiting for a sync. */
export function useSendMail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (d: Draft) => {
      unwrap(
        await dataClient.mutations.sendMail({
          mailboxId: d.mailboxId,
          to: d.to,
          cc: d.cc || undefined,
          bcc: d.bcc || undefined,
          attachments: d.attachments || undefined,
          subject: d.subject,
          body: d.body,
          inReplyTo: d.inReplyTo ?? undefined,
          references: d.references ?? undefined,
          threadId: d.threadId ?? undefined,
        }),
      );
      return d;
    },
    onSuccess: (d) => {
      const addresses = entriesIn(`${d.to}, ${d.cc}, ${d.bcc}`).map(bareAddress);
      qc.setQueryData<Set<string>>(
        KNOWN_SENDERS_KEY,
        (set) => new Set([...(set ?? []), ...addresses]),
      );
    },
  });
}
