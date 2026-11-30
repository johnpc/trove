import { describe, it, expect, afterEach } from 'vitest';
import { overlayUp } from './overlayUp';

describe('overlayUp', () => {
  afterEach(() => document.body.replaceChildren());

  it('sees a presented overlay, not a closed controlled one', () => {
    expect(overlayUp()).toBe(false);
    const alert = document.createElement('ion-alert') as HTMLElement & { isOpen?: boolean };
    alert.isOpen = false;
    document.body.append(alert);
    expect(overlayUp()).toBe(false);
    alert.isOpen = true;
    expect(overlayUp()).toBe(true);
    const sheet = document.createElement('ion-action-sheet');
    sheet.classList.add('overlay-hidden');
    alert.remove();
    document.body.append(sheet);
    expect(overlayUp()).toBe(false);
    sheet.classList.remove('overlay-hidden');
    expect(overlayUp()).toBe(true);
  });
});
