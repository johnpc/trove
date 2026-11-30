import { describe, it, expect } from 'vitest';
import {
  composeTransition,
  initialCompose,
  isOnScreen,
  isSending,
  isWritable,
  sendError,
  type ComposeEvent,
  type ComposeState,
} from './compose';

const after = (events: ComposeEvent[], from: ComposeState = initialCompose) =>
  events.reduce(composeTransition, from);

describe('compose machine', () => {
  it('waits for its seed, then is writable and clean', () => {
    expect(initialCompose).toEqual({ status: 'loading' });
    expect(isWritable(initialCompose)).toBe(false);
    const writing = after([{ type: 'READY' }]);
    expect(writing).toEqual({ status: 'writing', error: null });
    expect(isWritable(writing)).toBe(true);
  });

  it('a quote that cannot be read leaves the draft unopenable until it is retried', () => {
    const gone = after([{ type: 'QUOTE_FAILED' }]);
    expect(gone).toEqual({ status: 'unavailable' });
    expect(isWritable(gone)).toBe(false);
    expect(after([{ type: 'READY' }], gone).status).toBe('writing');
  });

  it('typing clears the last failure, and a late seed cannot reset the draft', () => {
    const typed = after([{ type: 'READY' }, { type: 'EDIT' }]);
    expect(typed).toEqual({ status: 'writing', error: null });
    expect(after([{ type: 'READY' }], typed)).toEqual(typed);
    const failedThenTyped = after([
      { type: 'READY' },
      { type: 'EDIT' },
      { type: 'SEND' },
      { type: 'FAILED', error: 'Gmail said no' },
      { type: 'EDIT' },
    ]);
    expect(sendError(failedThenTyped)).toBeNull();
  });

  it('sending holds, then lands or comes back with the reason', () => {
    const sending = after([{ type: 'READY' }, { type: 'EDIT' }, { type: 'SEND' }]);
    expect(isSending(sending)).toBe(true);
    expect(isWritable(sending)).toBe(false);
    expect(isOnScreen(sending)).toBe(true); // the form stays put; only Send waits
    expect(isOnScreen(initialCompose)).toBe(false);
    expect(after([{ type: 'SEND' }], sending)).toEqual(sending);
    expect(after([{ type: 'SENT' }], sending)).toEqual({ status: 'sent' });
    const failed = after([{ type: 'FAILED', error: 'Gmail needs permission' }], sending);
    expect(failed).toEqual({ status: 'writing', error: 'Gmail needs permission' });
    expect(sendError(failed)).toBe('Gmail needs permission');
  });

  it('every event is ignored in a state that cannot answer it', () => {
    const sent: ComposeState = { status: 'sent' };
    const events: ComposeEvent[] = [
      { type: 'READY' },
      { type: 'QUOTE_FAILED' },
      { type: 'EDIT' },
      { type: 'SEND' },
      { type: 'SENT' },
      { type: 'FAILED', error: 'x' },
    ];
    for (const e of events) expect(composeTransition(sent, e)).toEqual(sent);
    expect(composeTransition({ status: 'loading' }, { type: 'EDIT' })).toEqual({
      status: 'loading',
    });
    expect(sendError({ status: 'loading' })).toBeNull();
  });
});
