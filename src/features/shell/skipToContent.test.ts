import { describe, it, expect, afterEach } from 'vitest';
import { skipToContent } from './skipToContent';

const page = (hidden: boolean, id: string) => {
  const el = document.createElement('div');
  el.className = hidden ? 'ion-page ion-page-hidden' : 'ion-page';
  const content = document.createElement('ion-content');
  content.id = id;
  el.append(content);
  document.body.append(el);
};

describe('skipToContent', () => {
  afterEach(() => document.body.replaceChildren());

  it('focuses the content of the page on screen, not a page Ionic kept mounted', () => {
    page(true, 'old');
    page(false, 'now');
    skipToContent();
    expect(document.activeElement?.id).toBe('now');
    expect(document.activeElement?.getAttribute('tabindex')).toBe('-1');
  });

  it('does nothing when there is no page yet', () => {
    skipToContent();
    expect(document.activeElement).toBe(document.body);
  });
});
