import { useCallback, useMemo, useReducer } from 'react';
import { useLocation } from 'react-router-dom';
import { connectTransition, initialConnect } from '../../state/connect';
import { approve, storedRefreshToken } from './connectApi';
import { callbackUrl, parseConnectRequest } from './connectRequest';

/** The connect page: what is being asked, and Approve / Not now. On approval
 * the browser is sent to the client's callback with the code. */
export function useConnectMcp(go: (url: string) => void = (url) => window.location.assign(url)) {
  const { search } = useLocation();
  const request = useMemo(() => parseConnectRequest(search), [search]);
  const [state, dispatch] = useReducer(connectTransition, initialConnect);
  const onApprove = useCallback(async () => {
    if ('error' in request) return;
    dispatch({ type: 'APPROVE' });
    try {
      const token = storedRefreshToken(window.localStorage);
      if (!token) throw new Error('No session to share — sign out and in again, then retry.');
      const code = await approve(request, token);
      const redirectTo = callbackUrl(request, code);
      dispatch({ type: 'APPROVED', redirectTo });
      go(redirectTo);
    } catch (e) {
      dispatch({ type: 'FAILED', error: e instanceof Error ? e.message : String(e) });
    }
  }, [request, go]);
  return {
    request,
    state,
    onApprove,
    onRefuse: () => dispatch({ type: 'REFUSE' }),
    onRetry: () => dispatch({ type: 'RETRY' }),
  };
}
