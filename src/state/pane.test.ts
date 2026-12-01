import { describe, expect, it } from 'vitest';
import type { ComposeState } from './compose';
import { paneStep } from './pane';

const writing: ComposeState = { status: 'writing', error: null };

describe('paneStep', () => {
  it('stays put when no row was asked for, in every state', () => {
    for (const s of [
      { status: 'loading' },
      { status: 'unavailable' },
      writing,
      { status: 'sending' },
      { status: 'sent' },
    ] as ComposeState[]) {
      expect(paneStep(s, false, false)).toBe('stay');
      expect(paneStep(s, true, false)).toBe('stay');
    }
  });

  it('waits while the draft is loading — a saved draft is not "untouched" yet', () => {
    // The bug: `dirty` is false before the seed exists, so this deleted a saved draft.
    expect(paneStep({ status: 'loading' }, false, true)).toBe('wait');
  });

  it('gives way for an untouched draft, keeps the pane for a written one', () => {
    expect(paneStep(writing, false, true)).toBe('yield');
    expect(paneStep(writing, true, true)).toBe('stay');
  });

  it('steps aside without deleting when the draft cannot open', () => {
    expect(paneStep({ status: 'unavailable' }, false, true)).toBe('park');
  });

  it('never interrupts a send, or the moment after it', () => {
    expect(paneStep({ status: 'sending' }, true, true)).toBe('stay');
    expect(paneStep({ status: 'sent' }, false, true)).toBe('stay');
  });
});
