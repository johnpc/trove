import { dataClient, unwrap } from '../../lib/dataClient';
import type { ConnectRequest } from './connectRequest';

/** The signed-in session's refresh token, as Amplify keeps it: the connector
 * acts with this, so a grant is this session and nothing wider. */
export function storedRefreshToken(
  storage: Pick<Storage, 'key' | 'length' | 'getItem'>,
): string | null {
  for (let i = 0; i < storage.length; i += 1) {
    const k = storage.key(i);
    if (k?.startsWith('CognitoIdentityServiceProvider.') && k.endsWith('.refreshToken'))
      return storage.getItem(k);
  }
  return null;
}

/** approveMcp: the server records the grant and hands back the code. */
export async function approve(req: ConnectRequest, refreshToken: string): Promise<string> {
  const code = unwrap(
    await dataClient.mutations.approveMcp({
      clientId: req.clientId,
      redirectUri: req.redirectUri,
      codeChallenge: req.codeChallenge,
      refreshToken,
      label: req.clientName,
    }),
  );
  if (!code) throw new Error('Trove did not hand back a code.');
  return code;
}
