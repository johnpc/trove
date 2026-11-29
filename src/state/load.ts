/** The four outcomes of any data screen, as one word. Error beats empty. */
export type LoadStatus = 'loading' | 'error' | 'empty' | 'ready';

export function loadStatus(q: {
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
}): LoadStatus {
  if (q.isLoading) return 'loading';
  if (q.isError) return 'error';
  if (q.isEmpty) return 'empty';
  return 'ready';
}
