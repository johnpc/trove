import { asKind, type Kind } from './kinds';
import { useSearchParam } from './searchParam';

/** The list's filter (All / Unread / Kept / Seen), kept in `?f=` so a reload,
 * Back, or a shared link keeps the view; "all" is the URL's silence. */
export function useListKind(): { kind: Kind; setKind: (k: Kind) => void } {
  const param = useSearchParam('f');
  return {
    kind: asKind(param.value),
    setKind: (k) => param.set(k === 'all' ? null : k),
  };
}
