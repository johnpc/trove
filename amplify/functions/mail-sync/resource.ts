import { defineFunction, secret } from '@aws-amplify/backend';

/** Every two minutes: pull new mail for every connected mailbox and push the
 * user's archive / restore decisions back to the provider. */
export const mailSync = defineFunction({
  name: 'mail-sync',
  entry: './handler.ts',
  resourceGroupName: 'data',
  schedule: 'every 2m',
  timeoutSeconds: 110,
  memoryMB: 512,
  environment: {
    GOOGLE_CLIENT_ID: '830048879847-kqtp1fqgfe8l4pq6p67l9ak8dvco2vn6.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: secret('GOOGLE_CLIENT_SECRET'),
  },
});
