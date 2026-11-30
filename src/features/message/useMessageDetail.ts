import { useCallback, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { loadStatus } from '../../state/load';
import { useTriageActions } from '../inbox/useTriageActions';
import { useMessage } from './messageApi';

/** Detail-screen orchestration: load the message, mark it seen + read on open, and
 * expose Keep / Archive (archive returns to the inbox with an Undo toast). */
export function useMessageDetail() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { message, isLoading, isError, refetch } = useMessage(id);
  const { markSeen, markRead, toggleKept, archiveMany } = useTriageActions();

  // Opening counts as seen (this session) and as read (the provider's state).
  useEffect(() => {
    if (!message) return;
    markSeen(message);
    markRead(message);
  }, [message, markSeen, markRead]);

  const keep = useCallback(() => {
    if (message) toggleKept(message);
  }, [message, toggleKept]);

  const archive = useCallback(() => {
    if (!message) return;
    archiveMany([message]);
    navigate('/inbox', { replace: true });
  }, [message, archiveMany, navigate]);

  const status = loadStatus({ isLoading, isError, isEmpty: !message });
  return { message, status, refetch, keep, archive };
}
