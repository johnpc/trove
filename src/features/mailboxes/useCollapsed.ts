import { useCallback, useState } from 'react';
import {
  isCollapsed,
  recallCollapsed,
  rememberCollapsed,
  toggleCollapsed,
} from '../../state/collapsed';

/** Which mailboxes are folded away, remembered on this device as it changes. */
export function useCollapsed() {
  const [folded, setFolded] = useState(recallCollapsed);
  const toggle = useCallback((mailboxId: string) => {
    setFolded((f) => {
      const next = toggleCollapsed(f, mailboxId);
      rememberCollapsed(next);
      return next;
    });
  }, []);
  return { collapsed: (mailboxId: string) => isCollapsed(folded, mailboxId), toggle };
}
