import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { rememberScreen } from '../../state/lastScreen';

/** A list screen notes that it is where the person is, so the next launch
 * opens here. Every mounted page sees the same location, so a hidden page
 * writes the same value as the one on screen — harmless. */
export function useRememberScreen() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    rememberScreen(pathname + search);
  }, [pathname, search]);
}
