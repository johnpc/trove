import { describe, it, expect } from 'vitest';
import { inboxClasses } from './inboxClasses';

describe('inboxClasses', () => {
  it('names the route, the split, and an empty list', () => {
    expect(inboxClasses('inbox', false, false)).toEqual({
      page: 'inbox-page inbox-page--inbox',
      layout: 'inbox__layout',
    });
    expect(inboxClasses('folder', true, true)).toEqual({
      page: 'inbox-page inbox-page--folder inbox-page--wide inbox-page--empty',
      layout: 'inbox__layout inbox__layout--empty',
    });
    expect(inboxClasses('archive', true, false).page).toBe(
      'inbox-page inbox-page--archive inbox-page--wide',
    );
  });
});
