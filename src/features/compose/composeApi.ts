import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { KNOWN_SENDERS_KEY } from '../inbox/knownSendersApi';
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
      const addresses = `${d.to},${d.cc}`
        .split(',')
        .map((p) => (p.match(/<([^>]+)>/)?.[1] ?? p).trim().toLowerCase())
        .filter((a) => a.includes('@'));
      qc.setQueryData<Set<string>>(
        KNOWN_SENDERS_KEY,
        (set) => new Set([...(set ?? []), ...addresses]),
      );
    },
  });
}
