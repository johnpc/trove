import { describe, it, expect } from 'vitest';
import { handleCognito, type Account } from './cognito';
import { str, obj } from './json';

const T = 'AWSCognitoIdentityProviderService.';
const account: Account = { sub: 'u1', email: 'E2E@trove.fake', password: 'pw' };

describe('fake cognito', () => {
  it('answers USER_SRP_AUTH with a PASSWORD_VERIFIER challenge, then mints tokens', () => {
    const start = handleCognito(
      `${T}InitiateAuth`,
      {
        AuthFlow: 'USER_SRP_AUTH',
        ClientId: 'c',
        AuthParameters: { USERNAME: 'e2e@trove.fake', SRP_A: 'ff' },
      },
      account,
    );
    expect(start.status).toBe(200);
    expect(start.body.ChallengeName).toBe('PASSWORD_VERIFIER');
    expect(str(obj(start.body.ChallengeParameters).USER_ID_FOR_SRP)).toBe('u1');
    const done = handleCognito(
      `${T}RespondToAuthChallenge`,
      { ClientId: 'c', ChallengeResponses: { USERNAME: 'e2e@trove.fake' } },
      account,
    );
    expect(
      str(
        obj(obj(done.body.AuthenticationResult).IdToken ? done.body.AuthenticationResult : {})
          .TokenType,
      ),
    ).toBe('Bearer');
  });

  it('rejects unknown users and wrong passwords', () => {
    expect(
      handleCognito(
        `${T}InitiateAuth`,
        { AuthFlow: 'USER_SRP_AUTH', AuthParameters: { USERNAME: 'who@x' } },
        account,
      ).body.__type,
    ).toBe('UserNotFoundException');
    expect(
      handleCognito(
        `${T}InitiateAuth`,
        {
          AuthFlow: 'USER_PASSWORD_AUTH',
          AuthParameters: { USERNAME: 'e2e@trove.fake', PASSWORD: 'nope' },
        },
        account,
      ).body.__type,
    ).toBe('NotAuthorizedException');
    expect(
      handleCognito(
        `${T}InitiateAuth`,
        {
          AuthFlow: 'USER_PASSWORD_AUTH',
          ClientId: 'c',
          AuthParameters: { USERNAME: 'e2e@trove.fake', PASSWORD: 'pw' },
        },
        account,
      ).status,
    ).toBe(200);
    expect(
      handleCognito(
        `${T}RespondToAuthChallenge`,
        { ChallengeResponses: { USERNAME: 'who@x' } },
        account,
      ).status,
    ).toBe(400);
  });

  it('refreshes, reads the user from its access token, signs out, and stubs sign-up/reset', () => {
    const refreshed = handleCognito(
      `${T}InitiateAuth`,
      { AuthFlow: 'REFRESH_TOKEN_AUTH', ClientId: 'c' },
      account,
    );
    const access = str(obj(refreshed.body.AuthenticationResult).AccessToken);
    expect(handleCognito(`${T}GetUser`, { AccessToken: access }, account).body.Username).toBe(
      'E2E@trove.fake',
    );
    expect(handleCognito(`${T}GetUser`, { AccessToken: 'x.y.z' }, account).status).toBe(400);
    expect(handleCognito(`${T}GlobalSignOut`, {}, account).status).toBe(200);
    expect(handleCognito(`${T}RevokeToken`, {}, account).status).toBe(200);
    expect(handleCognito(`${T}DeleteUser`, {}, account).status).toBe(200);
    expect(handleCognito(`${T}SignUp`, { Username: 'n@x' }, account).body.UserConfirmed).toBe(
      false,
    );
    expect(handleCognito(`${T}ConfirmSignUp`, {}, account).status).toBe(200);
    expect(handleCognito(`${T}ForgotPassword`, { Username: 'n@x' }, account).status).toBe(200);
    expect(handleCognito(`${T}ConfirmForgotPassword`, {}, account).status).toBe(200);
    expect(handleCognito(`${T}Nope`, {}, account).status).toBe(400);
  });
});
