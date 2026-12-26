import { dataClient } from '../mail/data';
import { runtimeEnv, type RuntimeEnv } from '../mail/env';
import { ownerOf } from '../mail/handlers';
import { approveMcp, type ApproveArgs } from '../mcp/approve';
import type { GrantClient } from '../mcp/grants';
import {
  isUrlEvent,
  originOf,
  toRequest,
  toResult,
  type UrlEvent,
  type UrlResult,
} from '../mcp/httpEvent';
import { route, type RouteEnv } from '../mcp/routes';

/** Two kinds of event land here: the Function URL (HTTP: OAuth + MCP) and the
 * AppSync mutation `approveMcp` from the connect page. */
export interface ApproveEvent {
  arguments: Partial<ApproveArgs>;
  identity: { sub: string; username: string };
  fieldName?: string;
}

/** What the routes need from the Lambda environment. */
export const routeEnvOf = (env: RuntimeEnv): RouteEnv => ({
  webUrl: env.TROVE_WEB_URL ?? 'https://trove.jpc.io',
  graphqlUrl: env.AMPLIFY_DATA_GRAPHQL_ENDPOINT,
  cognitoUrl: `https://cognito-idp.${env.AWS_REGION}.amazonaws.com/`,
  cognitoClientId: env.COGNITO_CLIENT_ID ?? '',
});

/** The mutation's arguments, every string present (the server checks them). */
export const approveArgsOf = (a: Partial<ApproveArgs>): ApproveArgs => ({
  clientId: a.clientId ?? '',
  redirectUri: a.redirectUri ?? '',
  codeChallenge: a.codeChallenge ?? '',
  refreshToken: a.refreshToken ?? '',
  label: a.label,
});

export const handler = async (event: UrlEvent | ApproveEvent): Promise<UrlResult | string> => {
  const env = runtimeEnv();
  const client: GrantClient = await dataClient(env);
  if (isUrlEvent(event))
    return toResult(await route(toRequest(event), originOf(event), routeEnvOf(env), client));
  return approveMcp(client, ownerOf(event.identity), approveArgsOf(event.arguments));
};
