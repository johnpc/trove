import { defineFunction, secret } from '@aws-amplify/backend';

/** The native-token triggers share one shape; only the name differs. */
export const socialTrigger = (name: string) =>
  defineFunction({
    name,
    entry: `../${name}/handler.ts`,
    // A cold start plus the first JWKS fetch can brush the 3 s default.
    timeoutSeconds: 15,
    environment: {
      // Audiences the native sheets and the web clients mint identity tokens for.
      APPLE_AUDIENCES: 'com.johncorser.trove,com.johncorser.trove.signin',
      GOOGLE_IOS_CLIENT_ID:
        '830048879847-j7nggfm7oc9ln9b21vgdm6t81p0ms76i.apps.googleusercontent.com',
      GOOGLE_WEB_CLIENT_ID: secret('GOOGLE_CLIENT_ID'),
    },
  });
