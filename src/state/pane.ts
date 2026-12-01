import type { ComposeState } from './compose';

/** What a draft open in the wide layout's pane does when the reader taps a
 * row in the list beside it (the row's id waits in the URL as `?m=`). It was
 * an effect with two booleans — `wanted && !dirty` → leave — and `dirty` is
 * false while a draft is still LOADING, so a saved draft opened beside the
 * list and a row tapped before it painted was deleted, not put down.
 *
 * - `stay`: nothing was asked for, or the draft holds writing (it keeps the
 *   pane until Cancel or Send, which land on the row asked for).
 * - `wait`: the draft is still loading; decide once it is on screen.
 * - `yield`: an untouched draft gives way at once — nothing typed is nothing lost.
 * - `park`: a draft that cannot open (its quoted message is gone) steps aside
 *   WITHOUT deleting whatever was saved under it. */
export type PaneStep = 'stay' | 'wait' | 'yield' | 'park';

export function paneStep(compose: ComposeState, dirty: boolean, wanted: boolean): PaneStep {
  if (!wanted) return 'stay';
  switch (compose.status) {
    case 'loading':
      return 'wait';
    case 'unavailable':
      return 'park';
    case 'writing':
      return dirty ? 'stay' : 'yield';
    case 'sending':
    case 'sent':
      return 'stay';
  }
}
