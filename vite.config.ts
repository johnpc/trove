/// <reference types="vitest" />
import { fileURLToPath } from 'node:url';
import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vitest/config';

// E2E_FAKE=1 points the app at the loopback fake backend (e2e/fake) instead of
// whatever amplify_outputs.json is on disk — CI runs the whole app with zero AWS.
const fakeOutputs = fileURLToPath(new URL('./e2e/fake/amplify_outputs.fake.json', import.meta.url));
const fakeStorage = fileURLToPath(new URL('./e2e/fake/storage.ts', import.meta.url));
const FAKE_PORT = process.env.E2E_FAKE_PORT ?? '8097';

// A second checkout (a worktree) runs its fake on another port: serve the
// committed fake outputs with that port swapped in, nothing to regenerate.
const fakePort = (): Plugin => ({
  name: 'trove-fake-port',
  enforce: 'pre',
  transform: (code, id) =>
    id === fakeOutputs && FAKE_PORT !== '8097'
      ? { code: code.replaceAll('127.0.0.1:8097', `127.0.0.1:${FAKE_PORT}`), map: null }
      : null,
});

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: process.env.E2E_FAKE
      ? [
          { find: /^\.\.\/\.\.\/amplify_outputs\.json$/, replacement: fakeOutputs },
          // A real upload needs AWS credentials the fake backend has none of.
          { find: 'aws-amplify/storage', replacement: fakeStorage },
        ]
      : [],
  },
  build: {
    rollupOptions: {
      output: {
        // Heavy vendors change far less often than app code: split them so they
        // stay cached across deploys and parse in parallel (rolldown's chunking API).
        advancedChunks: {
          groups: [
            {
              name: 'amplify',
              test: /node_modules[\\/](aws-amplify|@aws-amplify|@aws-sdk|@smithy)/,
            },
            { name: 'ionic', test: /node_modules[\\/](@ionic|ionicons|@stencil)/ },
            { name: 'query', test: /node_modules[\\/]@tanstack/ },
          ],
        },
      },
    },
  },
  plugins: [fakePort(), react(), legacy()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    // Generous timeout so async hook/waitFor tests don't flake under the CPU
    // contention of the pre-commit hook (build + tests running together).
    testTimeout: 15000,
    // Acceptance tests live in e2e/ and run under Playwright, not Vitest.
    include: [
      'src/**/*.test.{ts,tsx}',
      'amplify/**/*.test.ts',
      'e2e/fake/**/*.test.ts',
      'mcp/**/*.test.ts',
    ],
    exclude: ['node_modules', 'dist', '.features-gen', '.git', '.claude', 'ios', 'android'],
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'json', 'json-summary', 'html'],
      reportsDirectory: './coverage',
      // Measure EVERY source + amplify LOGIC file, even untested ones.
      include: ['src/**/*.{ts,tsx}', 'amplify/**/*.ts', 'e2e/fake/**/*.ts', 'mcp/**/*.ts'],
      // Excluded: tests, type decls, setup — AND declarative amplify files
      // (resource/backend config, fixture data) + the seed runner entrypoint
      // (side-effects on import; its logic lives in tested helpers).
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/**/*.d.ts',
        'src/setupTests.ts',
        'amplify/**/*.test.ts',
        'amplify/**/resource.ts',
        'amplify/backend.ts',
        'amplify/seed/fixtures/**',
        'amplify/seed/seed.ts',
        'e2e/fake/**/*.test.ts',
        'mcp/**/*.test.ts',
        // Reads the macOS Keychain; a process-level side effect, not unit logic.
        'mcp/keychain.ts',
        // The listener bootstrap at the bottom of server.ts only runs as a process.
        'e2e/fake/server.ts',
      ],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
