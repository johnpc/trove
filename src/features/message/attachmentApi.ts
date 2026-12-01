import { useMutation, useQuery } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { showToast } from '../shell/toastBus';
import type { Attachment } from './attachmentList';

/** Where an opened attachment goes: a tab opened IN the tap, before the link
 * is known — Safari drops a window.open that waits on a network reply. */
export interface Opener {
  open(): { go(url: string): void; abandon(): void };
}

/** A new tab when the browser allows one; this window when it refuses. */
const browserOpener: Opener = {
  open() {
    const w = window.open('', '_blank');
    return {
      go: (url) => (w ? w.location.replace(url) : window.location.assign(url)),
      abandon: () => w?.close(),
    };
  },
};

/** The link to one attachment, for showing it in place (an image thumbnail).
 * Cached per message and part: the link lasts an hour, so reopening the
 * message reuses it instead of fetching the bytes again. */
export function useAttachmentLink(messageId: string, file: Attachment, enabled: boolean) {
  return useQuery({
    queryKey: ['attachmentLink', messageId, file.part],
    queryFn: async () =>
      unwrap(await dataClient.queries.attachmentUrl({ messageId, part: file.part })),
    enabled,
    staleTime: 45 * 60 * 1000,
    retry: false,
  });
}

/** Fetch one attachment's link and show the file in the tab opened for it. */
export function useOpenAttachment(messageId: string, opener: Opener = browserOpener) {
  return useMutation({
    mutationFn: async (file: Attachment) => {
      const tab = opener.open();
      try {
        const url = unwrap(await dataClient.queries.attachmentUrl({ messageId, part: file.part }));
        if (!url) throw new Error('No link came back.');
        tab.go(url);
      } catch (e) {
        tab.abandon();
        showToast(`Couldn't open ${file.name}: ${e instanceof Error ? e.message : 'unknown'}`);
        throw e;
      }
    },
  });
}
