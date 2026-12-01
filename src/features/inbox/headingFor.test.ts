import { describe, it, expect } from 'vitest';
import { headingFor } from './headingFor';

describe('headingFor', () => {
  it('names the list the way Apple Mail does, the same at every width', () => {
    // One name for the unified list: it was "Inbox" beside a sidebar and
    // "All Inboxes" on a phone, and a reader's vocabulary changed with the device.
    expect(headingFor('inbox', undefined, 'Inbox')).toBe('All Inboxes');
    expect(headingFor('inbox', 'Work', 'Inbox')).toBe('Work');
    expect(headingFor('archive', 'Work', 'Archive')).toBe('Work');
    expect(headingFor('archive', undefined, 'Archive')).toBe('Archive');
    expect(headingFor('folder', 'Work', 'Receipts')).toBe('Receipts');
  });
});
