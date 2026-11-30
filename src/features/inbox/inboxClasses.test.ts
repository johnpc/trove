import { describe, it, expect } from 'vitest';
import { inboxClasses } from './inboxClasses';

describe('inboxClasses', () => {
  it('names the route and the split, and nothing else', () => {
    expect(inboxClasses('inbox', false)).toEqual({
      page: 'inbox-page inbox-page--inbox',
      layout: 'inbox__layout',
    });
    expect(inboxClasses('folder', true).page).toBe(
      'inbox-page inbox-page--folder inbox-page--wide',
    );
  });
});
