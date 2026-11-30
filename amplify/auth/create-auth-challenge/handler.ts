import type { CreateAuthChallengeTriggerHandler } from 'aws-lambda';

/** Nothing to generate: the challenge is "prove you hold a provider token for
 * this account's email". The public parameter tells the client what to send. */
export const handler: CreateAuthChallengeTriggerHandler = async (event) => {
  event.response.publicChallengeParameters = { kind: 'social-token' };
  event.response.privateChallengeParameters = {};
  event.response.challengeMetadata = 'SOCIAL_TOKEN';
  return event;
};
