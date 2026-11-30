import type { PreSignUpTriggerHandler } from 'aws-lambda';
import { parseAnswer, verifiedEmail } from '../social-token/verify';

/** A native social sign-up carries the provider token in clientMetadata. When
 * it verifies for the very email being registered, the account is confirmed
 * and its email marked verified on the spot — the provider already proved it.
 * Plain email sign-ups are untouched and still confirm by code. */
export const handler: PreSignUpTriggerHandler = async (event) => {
  const meta = event.request.clientMetadata ?? {};
  const answer = parseAnswer(
    meta.provider && meta.token
      ? JSON.stringify({ provider: meta.provider, token: meta.token })
      : undefined,
  );
  if (!answer) return event;
  const email = await verifiedEmail(answer);
  const signingUp = event.request.userAttributes.email?.toLowerCase();
  if (email && signingUp && email === signingUp) {
    event.response.autoConfirmUser = true;
    event.response.autoVerifyEmail = true;
  }
  return event;
};
