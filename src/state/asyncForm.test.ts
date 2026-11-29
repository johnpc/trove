import { describe, it, expect } from 'vitest';
import { formTransition, initialForm, isBusy, type FormState } from './asyncForm';

describe('asyncForm machine', () => {
  const submitting: FormState = { status: 'submitting', error: null };
  const failed: FormState = { status: 'failed', error: 'nope' };

  it('SUBMIT starts submitting and clears a previous error, but never double-submits', () => {
    expect(formTransition(initialForm, { type: 'SUBMIT' })).toEqual(submitting);
    expect(formTransition(failed, { type: 'SUBMIT' })).toEqual(submitting);
    expect(formTransition(submitting, { type: 'SUBMIT' })).toBe(submitting);
  });

  it('SUCCEEDED returns to idle; FAILED records the message', () => {
    expect(formTransition(submitting, { type: 'SUCCEEDED' })).toEqual(initialForm);
    expect(formTransition(submitting, { type: 'FAILED', error: 'bad' })).toEqual({
      status: 'failed',
      error: 'bad',
    });
  });

  it('isBusy is true only while submitting', () => {
    expect(isBusy(submitting)).toBe(true);
    expect(isBusy(initialForm)).toBe(false);
    expect(isBusy(failed)).toBe(false);
  });
});
