import { useCallback, useEffect } from 'react';
import { overlayUp } from '../shell/overlayUp';
import { focusRow } from './focusRow';
import type { InboxMessage } from './triage';

interface Args {
  enabled: boolean;
  messages: InboxMessage[];
  selected: string | null;
  select: (id: string | null) => void;
  archive: (id: string) => void;
  keep: (id: string) => void;
}

/** The row after `id` (or before, with -1); the nearest one that exists. */
export function neighbour(list: InboxMessage[], id: string | null, dir: 1 | -1): string | null {
  if (list.length === 0) return null;
  const i = list.findIndex((m) => m.id === id);
  if (i < 0) return list[0].id;
  return list[Math.min(list.length - 1, Math.max(0, i + dir))]?.id ?? null;
}

type InboxKey = 'down' | 'up' | 'close' | 'archive' | 'keep';

/** The action a keydown means, or null: nothing in fields, nothing with modifiers. */
function keyAction(e: KeyboardEvent): InboxKey | null {
  const t = e.target as HTMLElement | null;
  // Shadow DOM retargets to the Ionic host (ION-INPUT), so match by ancestry.
  if (t?.closest?.('input,textarea,select,ion-input,ion-textarea,ion-searchbar,[contenteditable]'))
    return null;
  if (e.metaKey || e.ctrlKey || e.altKey) return null;
  if (overlayUp()) return null; // a sheet, alert or popover owns the keyboard while it is up
  if (e.repeat && (e.key === 'e' || e.key === 'k')) return null; // holding e is not ten archives
  const table: Record<string, InboxKey> = {
    ArrowDown: 'down',
    ArrowUp: 'up',
    Escape: 'close',
    e: 'archive',
    k: 'keep',
  };
  return table[e.key] ?? null;
}

/** Desktop keyboard: ↑/↓ walk the list, e archives the open message and moves
 * on, k toggles keep, Esc closes the pane. Only while the layout is wide and
 * the focus is not in a field. Also hands back `advance`, used after an
 * archive from the pane so the next message opens instead of "No message". */
export function useInboxKeys({ enabled, messages, selected, select, archive, keep }: Args) {
  const advance = useCallback(() => {
    if (!selected) return;
    // The row that now sits where the open one was; the previous one at the end.
    const i = messages.findIndex((m) => m.id === selected);
    const rest = messages.filter((m) => m.id !== selected);
    select(rest[Math.min(Math.max(i, 0), rest.length - 1)]?.id ?? null);
  }, [messages, selected, select]);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const action = keyAction(e);
      if (action === 'down' || action === 'up') {
        e.preventDefault();
        const next = neighbour(messages, selected, action === 'down' ? 1 : -1);
        select(next);
        focusRow(next);
      } else if (action === 'close') select(null);
      else if (action === 'archive' && selected) {
        advance();
        archive(selected);
      } else if (action === 'keep' && selected) keep(selected);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, messages, selected, select, archive, keep, advance]);

  return { advance };
}
