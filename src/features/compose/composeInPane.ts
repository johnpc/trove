/** Where a wide screen composes: the inbox list stays, the draft takes the pane.
 * The draft's params (mode, quote, to…) travel along; `compose=1` opens it. */
export function composeInPane(search: string): string {
  const q = new URLSearchParams(search);
  q.set('compose', '1');
  q.delete('m');
  return `/inbox?${q.toString()}`;
}
