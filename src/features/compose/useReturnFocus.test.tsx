import { render } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { useReturnFocus } from './useReturnFocus';

function Pane() {
  useReturnFocus();
  return <button type="button">Cancel</button>;
}

describe('useReturnFocus', () => {
  afterEach(() => document.body.replaceChildren());

  it('puts focus back on whatever opened the draft', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const { unmount } = render(<Pane />);
    unmount();
    expect(document.activeElement).toBe(opener);
  });

  it('falls back to the page content when the opener has gone', () => {
    const page = document.createElement('div');
    page.className = 'ion-page';
    const content = document.createElement('ion-content');
    page.append(content);
    document.body.append(page);
    const { unmount } = render(<Pane />);
    unmount();
    expect(document.activeElement).toBe(content);
  });
});
