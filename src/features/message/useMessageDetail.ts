import { useIonViewWillEnter } from '@ionic/react';
import { useCallback, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { listPathFor } from './listPath';
import { useMessageView } from './useMessageView';

/** The message page (`/mail/:id`): the shared message view, and archive / move
 * return to the list the message came from (inbox, its folder, or the
 * Archive) with the Undo toast still up. */
export function useMessageDetail() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  // Where to return is remembered from the message as it was before the action
  // (a moved message's new folder is not where it came from).
  const home = useRef('/inbox');
  const back = useCallback(() => navigate(home.current, { replace: true }), [navigate]);
  const view = useMessageView(id, back);
  // Ionic keeps this page mounted when the reader goes back; entering it again
  // is a new open, so the message counts as read again.
  useIonViewWillEnter(view.reopen);
  const path = view.message ? listPathFor(view.message) : null;
  useEffect(() => {
    if (path) home.current = path;
  }, [path]);
  return view;
}
