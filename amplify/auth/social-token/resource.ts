import { defineFunction } from '@aws-amplify/backend';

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
      // Public client ids, not secrets. (A `secret()` here would reach the
      // handler only through Amplify's generated env module; `process.env`
      // holds a placeholder string, which silently fails the audience check.)
      GOOGLE_WEB_CLIENT_ID:
        '830048879847-kqtp1fqgfe8l4pq6p67l9ak8dvco2vn6.apps.googleusercontent.com',
    },
  });
