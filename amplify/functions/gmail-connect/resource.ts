import { defineFunction, secret } from '@aws-amplify/backend';

/** Custom mutation handler: exchanges a Gmail OAuth code, creates the Mailbox
 * + secret, and runs the first pull. Lives in the data group because it both
 * serves a mutation and reads/writes the models. */
export const gmailConnect = defineFunction({
  name: 'gmail-connect',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 60,
  memoryMB: 512,
  environment: {
    GOOGLE_CLIENT_ID: '830048879847-kqtp1fqgfe8l4pq6p67l9ak8dvco2vn6.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: secret('GOOGLE_CLIENT_SECRET'),
  },
});
