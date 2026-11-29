#!/usr/bin/env node
/**
 * Regenerate e2e/fake/amplify_outputs.fake.json from the real amplify_outputs.json.
 * The fake keeps the real `model_introspection` (the Data client builds its typed
 * `models` from it) and swaps every endpoint/id for the loopback fake backend.
 * Re-run after changing amplify/data/resource.ts:  node scripts/gen-fake-outputs.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PORT = process.env.E2E_FAKE_PORT ?? '8097';
const real = JSON.parse(readFileSync('amplify_outputs.json', 'utf8'));
const fake = {
  ...real,
  // No identity pool: with one configured, fetchAuthSession() also asks the REAL
  // Cognito Identity service for AWS credentials, which the fake cannot answer.
  auth: {
    ...Object.fromEntries(Object.entries(real.auth).filter(([k]) => k !== 'identity_pool_id')),
    user_pool_id: 'us-west-2_FAKE00000',
    user_pool_client_id: 'fakeclientid000000000000',
    unauthenticated_identities_enabled: false,
  },
  data: { ...real.data, url: `http://127.0.0.1:${PORT}/graphql` },
  custom: { cognitoEndpoint: `http://127.0.0.1:${PORT}/cognito` },
};
writeFileSync('e2e/fake/amplify_outputs.fake.json', JSON.stringify(fake, null, 2) + '\n');
console.log(
  `wrote e2e/fake/amplify_outputs.fake.json (${Object.keys(fake.data.model_introspection.models).length} models)`,
);
