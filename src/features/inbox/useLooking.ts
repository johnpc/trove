import { useIonViewDidEnter } from '@ionic/react';
import { useCallback, useEffect } from 'react';
import { onScreenPage, usePresence } from './usePresence';

/**
 * Calls `onLooking` when the person is looking at the list holding `rowNow()`: it is
 * the page in front with the app in the foreground (checked when the page
 * enters, when the app returns, and whenever the caller asks — e.g. once the
 * first row has painted), or they touched it there. A list Ionic keeps mounted
 * behind another page is not being looked at. Returns the on-demand check.
 */
export function useLooking(rowNow: () => HTMLElement | null, onLooking: () => void): () => void {
  usePresence(
    onLooking,
    useCallback(() => onScreenPage(rowNow()), [rowNow]),
  );
  const check = useCallback(() => {
    const el = rowNow();
    if (el && document.visibilityState !== 'hidden' && onScreenPage(el)) onLooking();
  }, [rowNow, onLooking]);
  useIonViewDidEnter(check);
  useEffect(() => {
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [check]);
  return check;
}
