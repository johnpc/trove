import { useInboxMessages } from '../inbox/inboxApi';

/** The messages either side of this one in the inbox, for Apple Mail's up /
 * down arrows on the message page; null at either end or off the list. */
export function useAdjacent(id: string) {
  const list = useInboxMessages().data ?? [];
  const i = list.findIndex((m) => m.id === id);
  return {
    prev: i > 0 ? list[i - 1].id : null,
    next: i >= 0 && i < list.length - 1 ? list[i + 1].id : null,
  };
}
