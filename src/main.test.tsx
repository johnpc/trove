import { describe, it, expect, vi } from 'vitest';

const render = vi.hoisted(() => vi.fn());
const registerServiceWorker = vi.hoisted(() => vi.fn());
vi.mock('react-dom/client', () => ({ createRoot: () => ({ render }) }));
vi.mock('./lib/amplify', () => ({}));
vi.mock('./App', () => ({ default: () => null }));
vi.mock('./lib/registerServiceWorker', () => ({ registerServiceWorker }));

describe('main', () => {
  it('mounts the app into #root and registers the service worker', async () => {
    document.body.innerHTML = '<div id="root"></div>';
    await import('./main');
    expect(render).toHaveBeenCalledOnce();
    expect(registerServiceWorker).toHaveBeenCalledOnce();
  });
});
