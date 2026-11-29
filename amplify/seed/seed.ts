/**
 * Idempotent seed runner: signs in as the test account, wipes its data, and
 * recreates the demo inbox so re-running converges to the same state.
 *
 * Usage:
 *   npm run e2e-config   # ensure amplify_outputs.json exists
 *   npm run seed         # runs this script via tsx
 */
import { signIn, signOut } from 'aws-amplify/auth';
import './seedClient'; // configures Amplify + loads .env.local
import { clearAll, seedInbox } from './seedInbox';

async function main() {
  const username = process.env.TEST_USERNAME;
  const password = process.env.TEST_PASSWORD;
  if (!username || !password) {
    throw new Error('TEST_USERNAME / TEST_PASSWORD required to seed (rows are owner-scoped).');
  }
  await signOut().catch(() => {});
  await signIn({ username, password });

  await clearAll();
  console.log('Cleared all models.');
  await seedInbox();

  await signOut().catch(() => {});
  console.log('Seed complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
