/** Shared Amplify client + helpers for the seed runner. */
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { Schema } from '../data/resource';

const here = dirname(fileURLToPath(import.meta.url));
const outputs = JSON.parse(readFileSync(resolve(here, '../../amplify_outputs.json'), 'utf8'));

Amplify.configure(outputs);

// Every Trove model is owner-scoped, so the seed signs in as the test account
// and reads/writes as that user through userPool.
export const USER = { authMode: 'userPool' } as const;
export const client = generateClient<Schema>(USER);

// Load TEST_USERNAME/TEST_PASSWORD from .env.local if not already in the env.
const envLocal = resolve(here, '../../.env.local');
if (existsSync(envLocal)) {
  for (const line of readFileSync(envLocal, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
