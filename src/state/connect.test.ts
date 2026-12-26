import { describe, expect, it } from 'vitest';
import { connectTransition as t, initialConnect, type ConnectState } from './connect';

const all: ConnectState[] = [
  { status: 'asking' },
  { status: 'approving' },
  { status: 'approved', redirectTo: 'https://claude.ai/cb?code=x' },
  { status: 'failed', error: 'no' },
  { status: 'refused' },
];

describe('connect machine', () => {
  it('approves once, lands on approved or failed, and failed can retry or refuse', () => {
    expect(t(initialConnect, { type: 'APPROVE' })).toEqual({ status: 'approving' });
    expect(t({ status: 'approving' }, { type: 'APPROVED', redirectTo: 'u' })).toEqual({
      status: 'approved',
      redirectTo: 'u',
    });
    expect(t({ status: 'approving' }, { type: 'FAILED', error: 'e' })).toEqual({
      status: 'failed',
      error: 'e',
    });
    expect(t({ status: 'failed', error: 'e' }, { type: 'RETRY' })).toEqual({ status: 'asking' });
    expect(t({ status: 'failed', error: 'e' }, { type: 'REFUSE' })).toEqual({ status: 'refused' });
    expect(t(initialConnect, { type: 'REFUSE' })).toEqual({ status: 'refused' });
  });

  it('is total: every other event leaves a state as it is', () => {
    for (const s of all) {
      if (s.status !== 'asking') expect(t(s, { type: 'APPROVE' })).toBe(s);
      if (s.status !== 'approving') {
        expect(t(s, { type: 'APPROVED', redirectTo: 'u' })).toBe(s);
        expect(t(s, { type: 'FAILED', error: 'e' })).toBe(s);
      }
      if (s.status !== 'failed') expect(t(s, { type: 'RETRY' })).toBe(s);
      if (s.status === 'approving' || s.status === 'approved' || s.status === 'refused')
        expect(t(s, { type: 'REFUSE' })).toBe(s);
    }
  });
});
