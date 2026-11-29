import {
  dwellTransition,
  initialDwell,
  PILL_COVER_PX,
  type DwellEvent,
  type DwellState,
} from '../../state/dwell';

const VISIBLE_RATIO = 0.6;

/** Per-row bookkeeping: where it is in the dwell machine, and its pending timer. */
interface Tracked {
  state: DwellState;
  timer?: ReturnType<typeof setTimeout>;
}

interface Ledger {
  rows: Map<Element, Tracked>;
  onScreen: Set<Element>;
  dwellMs: number;
  onSeen: (id: string) => void;
}

type Step = (el: Element, event: DwellEvent, obs: IntersectionObserver) => void;

/** Feed one event into a row's dwell machine; arm/cancel its timer; report `seen` once. */
function makeStep(ledger: Ledger): Step {
  const step: Step = (el, event, obs) => {
    const row = ledger.rows.get(el) ?? { state: initialDwell };
    const next = dwellTransition(row.state, event);
    clearTimeout(row.timer);
    const tracked: Tracked = { state: next };
    if (next.status === 'dwelling') {
      tracked.timer = setTimeout(() => step(el, { type: 'TIMEOUT' }, obs), ledger.dwellMs);
    }
    ledger.rows.set(el, tracked);
    if (next.status === 'seen' && row.state.status !== 'seen') {
      obs.unobserve(el);
      ledger.onScreen.delete(el);
      const id = (el as HTMLElement).dataset.messageId;
      if (id) ledger.onSeen(id);
    }
  };
  return step;
}

export interface SeenObserver {
  observer: IntersectionObserver;
  /** The person showed up: rows already on screen start dwelling now. */
  arm: () => void;
  dispose: () => void;
}

/**
 * Visibility → dwell machine. Each row's ENTER arms a timer whose TIMEOUT may
 * land on `seen`; LEAVE cancels it. Until `arm()` is called (the person has
 * interacted) rows are only remembered as visible, never dwelling. Rows under
 * the sweep pill are not "on screen" (rootMargin).
 */
export function createSeenObserver(onSeen: (id: string) => void, dwellMs: number): SeenObserver {
  const ledger: Ledger = { rows: new Map(), onScreen: new Set(), dwellMs, onSeen };
  const step = makeStep(ledger);
  let armed = false;

  const observer = new IntersectionObserver(
    (entries, obs) => {
      for (const e of entries) {
        if (e.isIntersecting) ledger.onScreen.add(e.target);
        else ledger.onScreen.delete(e.target);
        if (e.isIntersecting && !armed) continue;
        step(e.target, { type: e.isIntersecting ? 'ENTER' : 'LEAVE' }, obs);
      }
    },
    { threshold: VISIBLE_RATIO, rootMargin: `0px 0px -${PILL_COVER_PX}px 0px` },
  );

  const arm = () => {
    if (armed) return;
    armed = true;
    for (const el of ledger.onScreen) step(el, { type: 'ENTER' }, observer);
  };
  const dispose = () => {
    observer.disconnect();
    for (const t of ledger.rows.values()) clearTimeout(t.timer);
    ledger.rows.clear();
    ledger.onScreen.clear();
  };
  return { observer, arm, dispose };
}
