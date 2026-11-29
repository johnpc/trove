import { useEffect } from 'react';

const BASE = 'Trove';

/** Set the document title to "<page> · Trove" while this screen is mounted,
 * restoring the previous title on unmount. Falsy titles leave it untouched. */
export function useDocumentTitle(title: string | null | undefined): void {
  useEffect(() => {
    if (!title) return;
    const previous = document.title;
    document.title = title === BASE ? BASE : `${title} · ${BASE}`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
