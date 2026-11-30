import { describe, it, expect } from 'vitest';
import { composeInPane, composeOnPage, isListPath, rememberList } from './composeInPane';

describe('composeInPane', () => {
  it('opens the draft beside the list the reader was on, keeping its filter and search', () => {
    rememberList('/archive', '?mailbox=mb-b&q=rope&m=old');
    expect(composeInPane('?mode=reply&quote=m1')).toBe(
      '/archive?mailbox=mb-b&q=rope&mode=reply&quote=m1&compose=1',
    );
    rememberList('/folder/mb-a/Receipts', '');
    expect(composeInPane('?to=a%40b.co')).toBe('/folder/mb-a/Receipts?to=a%40b.co&compose=1');
  });

  it('takes a pane draft back to its own page with only the draft params', () => {
    expect(composeOnPage('?mailbox=mb-b&compose=1&mode=forward&quote=m2&m=x')).toBe(
      '/compose?mode=forward&quote=m2',
    );
    expect(composeOnPage('?compose=1')).toBe('/compose');
  });

  it('knows which paths belong to which list page', () => {
    expect(isListPath('inbox', '/')).toBe(true);
    expect(isListPath('inbox', '/inbox')).toBe(true);
    expect(isListPath('inbox', '/compose')).toBe(false);
    expect(isListPath('archive', '/archive')).toBe(true);
    expect(isListPath('folder', '/folder/mb/Receipts')).toBe(true);
    expect(isListPath('folder', '/inbox')).toBe(false);
  });
});
