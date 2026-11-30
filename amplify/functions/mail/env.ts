/** What the mail functions read from the Lambda environment. Amplify resolves
 * `secret()` values into process.env at cold start, so plain reads are right. */
export interface RuntimeEnv {
  AMPLIFY_DATA_GRAPHQL_ENDPOINT: string;
  AMPLIFY_DATA_DEFAULT_NAME: string;
  AWS_REGION: string;
  AWS_ACCESS_KEY_ID: string;
  AWS_SECRET_ACCESS_KEY: string;
  AWS_SESSION_TOKEN: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  [key: string]: string | undefined;
}

export const runtimeEnv = (): RuntimeEnv => process.env as RuntimeEnv;

export const googleApp = (env: RuntimeEnv) => ({
  clientId: env.GOOGLE_CLIENT_ID,
  clientSecret: env.GOOGLE_CLIENT_SECRET,
});
