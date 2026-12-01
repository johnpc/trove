/** The message a reply or forward quotes, as a lifecycle: nothing to quote,
 * waiting for it, found, or missing. It was three booleans recomputed from the
 * live caches on every render, so a quoted row that LEFT the inbox cache while
 * the reply was being written (archived from the list beside it, moved by a
 * sync) turned `done` false again: the seed went null, the form blanked to a
 * spinner mid-sentence and what was typed stopped saving.
 *
 * `found` is sticky for its id: once a reply has the message it quotes, no
 * cache coming or going can take it away. A different id starts over. */
export type QuoteState<M> =
  | { status: 'none' }
  | { status: 'waiting'; id: string }
  | { status: 'found'; id: string; message: M }
  | { status: 'missing'; id: string };

/** What the caches and the fetch say right now. */
export interface QuoteLook<M> {
  id: string | null;
  /** The message, if some cache or the fetch has it with its body. */
  found: M | undefined;
  /** The fetch answered with nothing, or failed. */
  missing: boolean;
}

export const initialQuote = { status: 'none' } as const;

export function quoteTransition<M>(state: QuoteState<M>, look: QuoteLook<M>): QuoteState<M> {
  if (!look.id) return state.status === 'none' ? state : initialQuote;
  const same = state.status !== 'none' && state.id === look.id;
  if (same && state.status === 'found') return state;
  if (look.found) return { status: 'found', id: look.id, message: look.found };
  if (look.missing)
    return same && state.status === 'missing' ? state : { status: 'missing', id: look.id };
  return same && state.status === 'waiting' ? state : { status: 'waiting', id: look.id };
}

/** The seed may be built: there is an answer either way. */
export const quoteSettled = <M>(s: QuoteState<M>) => s.status !== 'waiting';
