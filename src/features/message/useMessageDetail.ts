import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMessageView } from './useMessageView';

/** The message page (`/mail/:id`): the shared message view, and archive
 * returns to the inbox with the Undo toast still up. */
export function useMessageDetail() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const back = useCallback(() => navigate('/inbox', { replace: true }), [navigate]);
  return useMessageView(id, back);
}
