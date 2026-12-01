import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { newDraftId } from './draftStore';

/** Every draft has an id in its URL, so two new messages are two drafts and a
 * saved one reopens by it. A compose URL without one is given one on arrival.
 * Only a compose URL: Ionic keeps the page mounted through the transition
 * away from it, when this location is already the LIST's. */
export function useDraftId() {
  const { search, pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const q = new URLSearchParams(search);
    const composing = pathname === '/compose' || q.get('compose') === '1';
    if (!composing || q.get('draft')) return;
    q.set('draft', newDraftId());
    navigate(`${pathname}?${q.toString()}`, { replace: true });
  }, [search, pathname, navigate]);
}
