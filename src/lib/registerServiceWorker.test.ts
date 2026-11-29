import { describe, it, expect, vi, afterEach } from 'vitest';
import { registerServiceWorker } from './registerServiceWorker';

describe('registerServiceWorker', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('does nothing when service workers are unsupported', () => {
    const add = vi.spyOn(window, 'addEventListener');
    registerServiceWorker();
    expect(add).not.toHaveBeenCalled();
  });

  it('registers /sw.js on window load and tolerates a failure', async () => {
    const register = vi.fn().mockRejectedValue(new Error('offline'));
    Object.defineProperty(navigator, 'serviceWorker', { value: { register }, configurable: true });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerServiceWorker();
    window.dispatchEvent(new Event('load'));
    expect(register).toHaveBeenCalledWith('/sw.js');
    await vi.waitFor(() => expect(warn).toHaveBeenCalled());
  });
});
