import { defineFunction, secret } from '@aws-amplify/backend';

/** Serves `countNuke` and `nukeMailbox`: how many messages in one mailbox's
 * inbox arrived before a cutoff, and archiving them — at the provider (so a
 * Gmail inbox Trove has pulled fifty rows of is really cleaned up) and here. */
export const nukeMailbox = defineFunction({
  name: 'nuke-mailbox',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 120,
  memoryMB: 512,
  environment: {
    GOOGLE_CLIENT_ID: '830048879847-kqtp1fqgfe8l4pq6p67l9ak8dvco2vn6.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: secret('GOOGLE_CLIENT_SECRET'),
  },
});
