import { describe, expect, it } from 'vitest';
import {
  deleteAccountTransition,
  initialDeleteAccount,
  type DeleteAccountEvent,
  type DeleteAccountState,
} from './deleteAccount';

const run = (events: DeleteAccountEvent[], from: DeleteAccountState = initialDeleteAccount) =>
  events.reduce(deleteAccountTransition, from);

describe('deleteAccount machine', () => {
  it('asks, confirms, deletes and is idle again when it is done', () => {
    expect(run([{ type: 'ASK' }])).toEqual({ status: 'confirming', error: null });
    expect(run([{ type: 'ASK' }, { type: 'CONFIRM' }])).toEqual({
      status: 'deleting',
      error: null,
    });
    expect(run([{ type: 'ASK' }, { type: 'CONFIRM' }, { type: 'DONE' }])).toBe(
      initialDeleteAccount,
    );
  });

  it('CANCEL only backs out of the question; CONFIRM only answers one', () => {
    expect(run([{ type: 'ASK' }, { type: 'CANCEL' }])).toBe(initialDeleteAccount);
    expect(deleteAccountTransition(initialDeleteAccount, { type: 'CONFIRM' })).toBe(
      initialDeleteAccount,
    );
    const deleting = run([{ type: 'ASK' }, { type: 'CONFIRM' }]);
    expect(deleteAccountTransition(deleting, { type: 'CANCEL' })).toBe(deleting);
    expect(deleteAccountTransition(deleting, { type: 'ASK' })).toBe(deleting);
  });

  it('records a failure, which asking again clears; DONE and FAILED mean nothing otherwise', () => {
    const failed = run([{ type: 'ASK' }, { type: 'CONFIRM' }, { type: 'FAILED', error: 'no' }]);
    expect(failed).toEqual({ status: 'failed', error: 'no' });
    expect(deleteAccountTransition(failed, { type: 'ASK' })).toEqual({
      status: 'confirming',
      error: null,
    });
    expect(deleteAccountTransition(initialDeleteAccount, { type: 'DONE' })).toBe(
      initialDeleteAccount,
    );
    expect(deleteAccountTransition(failed, { type: 'FAILED', error: 'again' })).toBe(failed);
  });
});
