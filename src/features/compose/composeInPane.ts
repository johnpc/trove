/** Where a wide screen composes: the list the reader was on stays, the draft
 * takes the pane. The draft's params (mode, quote, to…) travel along;
 * `compose=1` opens it. The list's own params (mailbox filter, search) stay. */
const DRAFT_PARAMS = ['draft', 'mode', 'quote', 'to', 'subject'];

/** Whether a path is one of this list page's own routes. */
export function isListPath(mode: 'inbox' | 'archive' | 'folder', pathname: string): boolean {
  if (mode === 'inbox') return pathname === '/' || pathname === '/inbox';
  if (mode === 'archive') return pathname === '/archive';
  return pathname.startsWith('/folder/');
}

let list = { pathname: '/inbox', search: '' };
/** Called by every list page render: the last list seen is the one to compose beside. */
export function rememberList(pathname: string, search: string) {
  list = { pathname, search };
}

export function composeInPane(search: string): string {
  const q = new URLSearchParams(list.search);
  q.delete('m');
  const draft = new URLSearchParams(search);
  for (const k of DRAFT_PARAMS) {
    const v = draft.get(k);
    if (v) q.set(k, v);
  }
  q.set('compose', '1');
  return `${list.pathname}?${q.toString()}`;
}

/** The reverse: a narrow screen takes the draft's params to the compose page. */
export function composeOnPage(search: string): string {
  const q = new URLSearchParams(search);
  const draft = new URLSearchParams();
  for (const k of DRAFT_PARAMS) {
    const v = q.get(k);
    if (v) draft.set(k, v);
  }
  const qs = draft.toString();
  return `/compose${qs ? `?${qs}` : ''}`;
}
