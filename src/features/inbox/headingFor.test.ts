import { describe, it, expect } from 'vitest';
import { headingFor } from './headingFor';

describe('headingFor', () => {
  it('names the list the way Apple Mail does on each layout', () => {
    expect(headingFor('inbox', false, undefined, 'Inbox')).toBe('All Inboxes');
    expect(headingFor('inbox', false, 'Work', 'Inbox')).toBe('Work');
    expect(headingFor('inbox', true, undefined, 'Inbox')).toBe('Inbox');
    expect(headingFor('inbox', true, 'Work', 'Inbox')).toBe('Work');
    expect(headingFor('archive', false, 'Work', 'Archive')).toBe('Work');
    expect(headingFor('archive', true, undefined, 'Archive')).toBe('Archive');
    expect(headingFor('folder', false, 'Work', 'Receipts')).toBe('Receipts');
  });
});
