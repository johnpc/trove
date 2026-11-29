import type { ResourcesConfig } from 'aws-amplify';

/** The generated outputs may carry a `custom.cognitoEndpoint` (the fake backend
 * does). Amplify's Gen2 outputs have no slot for it, so apply it to the parsed
 * config here. Pure over its inputs. */
export function withCognitoEndpoint(
  config: ResourcesConfig,
  endpoint: string | undefined,
): ResourcesConfig {
  if (!endpoint || !config.Auth?.Cognito) return config;
  const Cognito = { ...config.Auth.Cognito, userPoolEndpoint: endpoint };
  const Auth = { ...config.Auth, Cognito } as ResourcesConfig['Auth'];
  return { ...config, Auth };
}

interface OutputsWithCustom {
  custom?: { cognitoEndpoint?: string };
}

/** Read the optional override off the raw outputs JSON (absent on real outputs). */
export function customCognitoEndpoint(outputs: object): string | undefined {
  return (outputs as OutputsWithCustom).custom?.cognitoEndpoint;
}
