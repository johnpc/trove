// Adds jest-dom's DOM matchers (toBeInTheDocument, toHaveTextContent, ...) to Vitest's expect.
import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

// Raise the default async timeout so waitFor assertions don't flake under the
// CPU contention of the pre-commit hook / CI (build + tests running together).
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
});

// Node defines `globalThis.localStorage` as an own property whose value is
// `undefined` (Web Storage without --localstorage-file), and jsdom never
// overwrites an existing global. The npm test scripts therefore pass
// NODE_OPTIONS=--no-experimental-webstorage; fail loudly if a run bypassed them.
if (typeof window !== 'undefined' && window.localStorage === undefined) {
  throw new Error(
    'localStorage is undefined: run Vitest via the npm scripts (NODE_OPTIONS=--no-experimental-webstorage)',
  );
}

// Isolate localStorage between tests (the theme preference lives there).
beforeEach(() => {
  window.localStorage.clear();
});

// jsdom doesn't implement matchMedia, which Ionic + the theme hook use.
window.matchMedia =
  window.matchMedia ||
  function (query: string): MediaQueryList {
    return {
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    };
  };
