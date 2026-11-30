import { describe, it, expect, vi, afterEach } from 'vitest';
import { focusRow } from './focusRow';

const row = (id: string) => {
  const el = document.createElement('div');
  el.dataset.messageId = id;
  const link = document.createElement('a');
  link.href = '#';
  el.append(link);
  el.scrollIntoView = vi.fn();
  document.body.append(el);
  return { el, link };
};

describe('focusRow', () => {
  afterEach(() => document.body.replaceChildren());

  it('focuses the row’s own control and brings it into view', async () => {
    const { el, link } = row('m1');
    focusRow('m1');
    await new Promise((r) => requestAnimationFrame(r));
    expect(document.activeElement).toBe(link);
    expect(el.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
  });

  it('does nothing without an id or a row', async () => {
    focusRow(null);
    focusRow('gone');
    await new Promise((r) => requestAnimationFrame(r));
    expect(document.activeElement).toBe(document.body);
  });
});
