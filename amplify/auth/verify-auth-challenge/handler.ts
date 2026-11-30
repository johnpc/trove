import type { VerifyAuthChallengeResponseTriggerHandler } from 'aws-lambda';
import { parseAnswer, verifiedEmail } from '../social-token/verify';

/** The answer is correct when the provider token verifies AND asserts the
 * email of the account being signed in — so a valid token for one account can
 * never open another. */
export const handler: VerifyAuthChallengeResponseTriggerHandler = async (event) => {
  const answer = parseAnswer(event.request.challengeAnswer);
  const expected = event.request.userAttributes.email?.toLowerCase();
  const email = answer ? await verifiedEmail(answer) : null;
  event.response.answerCorrect = Boolean(email && expected && email === expected);
  if (email && !event.response.answerCorrect) {
    console.warn('social-token email mismatch', { tokenEmail: email, accountEmail: expected });
  }
  return event;
};
