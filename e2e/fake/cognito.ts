/** Just enough of the Cognito IdP wire protocol for Amplify's sign-in flows.
 * SRP is not verified: any PASSWORD_VERIFIER answer for a known user succeeds.
 * USER_PASSWORD_AUTH checks the password so a wrong one still fails loudly. */
import { obj, str, type JsonObject } from './json';
import { mintTokens, subFromToken, type FakeUser } from './jwt';

export interface Account extends FakeUser {
  password: string;
}

export interface CognitoReply {
  status: number;
  body: JsonObject;
}

type Handler = (body: JsonObject, account: Account) => CognitoReply;

const ok = (body: JsonObject): CognitoReply => ({ status: 200, body });
const err = (type: string, message: string): CognitoReply => ({
  status: 400,
  body: { __type: type, message },
});
const notAuthorized = () => err('NotAuthorizedException', 'Incorrect username or password.');

const SRP_B = 'a'.repeat(512); // any nonzero 2048-bit value keeps the client's SRP math happy
const SALT = '0123456789abcdef0123456789abcdef';

const tokens = (body: JsonObject, account: Account) =>
  ok({
    AuthenticationResult: { ...mintTokens(account, str(body.ClientId)) },
    ChallengeParameters: {},
  });

// Amplify answers the SRP challenge with USER_ID_FOR_SRP (the sub), not the email.
const knownUser = (name: string, account: Account) =>
  name.toLowerCase() === account.email.toLowerCase() || name === account.sub;

const initiateAuth: Handler = (body, account) => {
  const flow = str(body.AuthFlow);
  const params = obj(body.AuthParameters);
  if (flow === 'REFRESH_TOKEN_AUTH') return tokens(body, account);
  if (!knownUser(str(params.USERNAME), account))
    return err('UserNotFoundException', 'User does not exist.');
  if (flow === 'USER_PASSWORD_AUTH') {
    return str(params.PASSWORD) === account.password ? tokens(body, account) : notAuthorized();
  }
  return ok({
    ChallengeName: 'PASSWORD_VERIFIER',
    ChallengeParameters: {
      SALT,
      SECRET_BLOCK: 'ZmFrZQ==',
      SRP_B,
      USERNAME: account.email,
      USER_ID_FOR_SRP: account.sub,
    },
  });
};

const respondToAuthChallenge: Handler = (body, account) =>
  knownUser(str(obj(body.ChallengeResponses).USERNAME), account)
    ? tokens(body, account)
    : notAuthorized();

const getUser: Handler = (body, account) =>
  subFromToken(str(body.AccessToken)) === account.sub
    ? ok({
        Username: account.email,
        UserAttributes: [
          { Name: 'sub', Value: account.sub },
          { Name: 'email', Value: account.email },
        ],
      })
    : err('NotAuthorizedException', 'Invalid Access Token');

const empty: Handler = () => ok({});
const delivery = (body: JsonObject) => ({
  Destination: str(body.Username),
  DeliveryMedium: 'EMAIL',
});

const HANDLERS: Record<string, Handler> = {
  InitiateAuth: initiateAuth,
  RespondToAuthChallenge: respondToAuthChallenge,
  GetUser: getUser,
  GlobalSignOut: empty,
  DeleteUser: empty,
  RevokeToken: empty,
  ConfirmSignUp: empty,
  ConfirmForgotPassword: empty,
  SignUp: (body) =>
    ok({ UserConfirmed: false, UserSub: 'new-user', CodeDeliveryDetails: delivery(body) }),
  ForgotPassword: (body) => ok({ CodeDeliveryDetails: delivery(body) }),
};

/** Dispatch on the `X-Amz-Target` operation name (`AWSCognitoIdentityProviderService.<Op>`). */
export function handleCognito(target: string, body: JsonObject, account: Account): CognitoReply {
  const op = target.split('.').pop() ?? '';
  const handler = HANDLERS[op];
  return handler
    ? handler(body, account)
    : err('UnknownOperationException', `Unsupported operation ${op}`);
}
