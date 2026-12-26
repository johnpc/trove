/** Where the MCP server talks to. Production Trove by default; the env
 * overrides point it at a sandbox or the e2e fake. */
export interface TroveEndpoints {
  graphqlUrl: string;
  cognitoUrl: string;
  clientId: string;
}

const PROD: TroveEndpoints = {
  graphqlUrl: 'https://xxu3uzshkradhibhs5b7msokxi.appsync-api.us-west-2.amazonaws.com/graphql',
  cognitoUrl: 'https://cognito-idp.us-west-2.amazonaws.com/',
  clientId: '7qe2833hsnmp917d5m63lsft92',
};

export function endpointsFrom(env: NodeJS.ProcessEnv): TroveEndpoints {
  return {
    graphqlUrl: env.TROVE_GRAPHQL_URL || PROD.graphqlUrl,
    cognitoUrl: env.TROVE_COGNITO_URL || PROD.cognitoUrl,
    clientId: env.TROVE_COGNITO_CLIENT_ID || PROD.clientId,
  };
}
