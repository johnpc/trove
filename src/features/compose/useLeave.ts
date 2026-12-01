import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/** The draft's own URL params; the list's (`mailbox`, `q`, `m`) are not ours to drop. */
const DRAFT_PARAMS = ['compose', 'draft', 'mode', 'quote', 'to', 'subject'];

/** Leave the compose screen without sending. In the reading pane the list
 * stays and the pane empties; on its own page, back where it was opened from,
 * or home when there is nothing behind it (new tab, reload). */
export function useLeave() {
  const { search, pathname, key: historyKey } = useLocation();
  const navigate = useNavigate();
  return useCallback(() => {
    const q = new URLSearchParams(search);
    if (q.get('compose')) {
      for (const k of DRAFT_PARAMS) q.delete(k);
      const qs = q.toString();
      navigate(`${pathname}${qs ? `?${qs}` : ''}`, { replace: true });
    } else if (historyKey === 'default') navigate('/inbox', { replace: true });
    else navigate(-1);
  }, [navigate, historyKey, search, pathname]);
}
