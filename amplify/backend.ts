import { defineBackend } from '@aws-amplify/backend';
import { Duration } from 'aws-cdk-lib';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';

/**
 * TROVE backend: Cognito (auth) + AppSync/DynamoDB (data). Provider sync
 * workers (Gmail / Graph / IMAP) land here as Lambdas in later slices, writing
 * Message rows straight to DynamoDB via their IAM roles.
 */
const backend = defineBackend({ auth, data, storage });

// Attachments are fetched from the provider on demand and parked for the link's
// lifetime; nothing is kept. The bucket empties itself a day later.
backend.storage.resources.cfnResources.cfnBucket.lifecycleConfiguration = {
  rules: [
    { id: 'attachments-expire', prefix: 'attachments/', status: 'Enabled', expirationInDays: 1 },
    // A draft's files wait at most a week for their send; a draft deleted or
    // forgotten leaves nothing behind.
    { id: 'outgoing-expire', prefix: 'outgoing/', status: 'Enabled', expirationInDays: 7 },
  ],
};

// Long-lived sessions: a mail app must not log people out monthly. Access/ID
// tokens stay short (1 day) and ride a 10-year refresh token (Cognito's max).
const { cfnUserPoolClient } = backend.auth.resources.cfnResources;
cfnUserPoolClient.refreshTokenValidity = Duration.days(3650).toDays();
cfnUserPoolClient.accessTokenValidity = Duration.days(1).toHours();
cfnUserPoolClient.idTokenValidity = Duration.days(1).toHours();
cfnUserPoolClient.tokenValidityUnits = {
  refreshToken: 'days',
  accessToken: 'hours',
  idToken: 'hours',
};
