import { defineFunction } from '@aws-amplify/backend';

/** Custom mutation handler: verifies an IMAP login, creates the Mailbox +
 * secret, and runs the first pull. */
export const imapConnect = defineFunction({
  name: 'imap-connect',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 90,
  memoryMB: 512,
});
