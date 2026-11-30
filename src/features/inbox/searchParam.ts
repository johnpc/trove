import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/** One URL search param as state: read it, and set/clear it in place (replace,
 * so the history holds one entry per screen). Both the mailbox filter and the
 * open message live this way, so back/forward and sharing just work. */
export function useSearchParam(name: string) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const value = new URLSearchParams(search).get(name);
  const withValue = useCallback(
    (v: string | null) => {
      const q = new URLSearchParams(search);
      if (v) q.set(name, v);
      else q.delete(name);
      const qs = q.toString();
      return `${pathname}${qs ? `?${qs}` : ''}`;
    },
    [name, pathname, search],
  );
  const set = useCallback(
    (v: string | null) => navigate(withValue(v), { replace: true }),
    [navigate, withValue],
  );
  return { value, set, withValue };
}
