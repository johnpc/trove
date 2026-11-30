/**
 * Configures Amplify (auth + data) from the generated outputs.
 *
 * `amplify_outputs.json` is gitignored and produced by `npm run e2e-config`
 * (sandbox) or `npm run prod-config` (deployed main). It holds the Cognito pool
 * + AppSync endpoint — public client config, not secrets. Import once at startup.
 * The fake backend's outputs add `custom.cognitoEndpoint`; honoured here.
 */
import { Amplify } from 'aws-amplify';
import outputs from '../../amplify_outputs.json';
import { customCognitoEndpoint, withCognitoEndpoint } from './amplifyConfig';
import { socialProviders } from './providers';

Amplify.configure(outputs);
const endpoint = customCognitoEndpoint(outputs);
if (endpoint) Amplify.configure(withCognitoEndpoint(Amplify.getConfig(), endpoint));

/** Social sign-in buttons to offer; derived from the outputs, not hard-coded. */
export const providers = socialProviders(outputs);

export { outputs };
