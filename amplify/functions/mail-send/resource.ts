import { defineFunction, secret } from '@aws-amplify/backend';

/** Custom mutation handler: sends one message from a connected mailbox (Gmail
 * API or SMTP for IMAP accounts) and notes the recipients as known senders. */
export const mailSend = defineFunction({
  name: 'mail-send',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 60,
  memoryMB: 512,
  environment: {
    GOOGLE_CLIENT_ID: secret('GOOGLE_CLIENT_ID'),
    GOOGLE_CLIENT_SECRET: secret('GOOGLE_CLIENT_SECRET'),
  },
});
