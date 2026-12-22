import { useEffect, useState } from 'react';

/** The value once it has held still for `ms`. A search field fires on every
 * keystroke; the mail server is asked once the typing pauses. */
export function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}
