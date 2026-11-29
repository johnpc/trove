import { defineBackend } from '@aws-amplify/backend';
import { Duration } from 'aws-cdk-lib';
import { auth } from './auth/resource';
import { data } from './data/resource';

/**
 * TROVE backend: Cognito (auth) + AppSync/DynamoDB (data). Provider sync
 * workers (Gmail / Graph / IMAP) land here as Lambdas in later slices, writing
 * Message rows straight to DynamoDB via their IAM roles.
 */
const backend = defineBackend({ auth, data });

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
