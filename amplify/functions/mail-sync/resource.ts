import { defineFunction, secret } from '@aws-amplify/backend';

/** Every quarter hour: pull new mail for every connected mailbox, push the
 * user's archive / restore decisions back to the provider, and notify. Five
 * minutes was most of what Trove cost to run (each tick reads every mailbox's
 * rows); a pull-to-refresh asks for mail NOW through `syncNow`, so the
 * background cadence only bounds how late a push notification can be. */
export const mailSync = defineFunction({
  name: 'mail-sync',
  entry: './handler.ts',
  resourceGroupName: 'data',
  schedule: 'every 15m',
  timeoutSeconds: 110,
  memoryMB: 512,
  environment: {
    GOOGLE_CLIENT_ID: '830048879847-kqtp1fqgfe8l4pq6p67l9ak8dvco2vn6.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: secret('GOOGLE_CLIENT_SECRET'),
    // Push: the key is secret; its id, the team and the topic are not. The key
    // is production-only and restricted to this app's bundle (Apple's
    // topic-specific key), so TestFlight and App Store builds are what it reaches.
    APNS_KEY: secret('APNS_KEY'),
    APNS_KEY_ID: '48U6Y7P25Z',
    APNS_TEAM_ID: 'JW5SC3NYUV',
    APNS_TOPIC: 'com.johncorser.trove',
    APNS_HOST: 'api.push.apple.com',
  },
});
