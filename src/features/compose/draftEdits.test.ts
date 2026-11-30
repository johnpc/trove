import { describe, it, expect } from 'vitest';
import { draftKey, forgetEdits, recallEdits, rememberEdits } from './draftEdits';

describe('draftEdits', () => {
  it('keys a draft by what seeds it, ignoring the list params around it', () => {
    expect(draftKey('?mode=reply&quote=m1&mailbox=a&compose=1&m=x')).toBe(
      draftKey('?quote=m1&mode=reply'),
    );
    expect(draftKey('?mode=reply&quote=m1')).not.toBe(draftKey('?mode=reply&quote=m2'));
  });

  it('remembers what was typed until the draft is sent or discarded', () => {
    const key = draftKey('?mode=new');
    expect(recallEdits(key)).toEqual({});
    rememberEdits(key, { body: 'hi' });
    expect(recallEdits(key)).toEqual({ body: 'hi' });
    forgetEdits(key);
    expect(recallEdits(key)).toEqual({});
  });
});
