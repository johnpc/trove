import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const PARAM = 'm';

/** On wide screens the open message lives in the URL (`?m=<id>`) beside the
 * mailbox filter, so the list stays put and back/forward walk the selection. */
export function useSelectedMessage() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const selected = params.get(PARAM);

  /** Where a row leads on a wide screen: the same list, with this message open. */
  const hrefFor = useCallback(
    (id: string) => {
      const q = new URLSearchParams(search);
      q.set(PARAM, id);
      return `${pathname}?${q.toString()}`;
    },
    [pathname, search],
  );

  const clear = useCallback(() => {
    const q = new URLSearchParams(search);
    q.delete(PARAM);
    const qs = q.toString();
    navigate({ pathname, search: qs ? `?${qs}` : '' }, { replace: true });
  }, [navigate, pathname, search]);

  return { selected, hrefFor, clear };
}
