import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const PARAM = 'mailbox';

/** The chosen mailbox lives in the URL (`?mailbox=<id>`), so it survives
 * back/forward and is shareable; null = every mailbox. */
export function useMailboxFilter() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const selected = new URLSearchParams(search).get(PARAM);
  const select = useCallback(
    (id: string | null) => {
      const q = new URLSearchParams(search);
      if (id) q.set(PARAM, id);
      else q.delete(PARAM);
      const qs = q.toString();
      navigate({ pathname, search: qs ? `?${qs}` : '' }, { replace: true });
    },
    [navigate, pathname, search],
  );
  return { selected, select };
}
