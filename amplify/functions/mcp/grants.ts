/** The grant table as the connector reads and writes it (McpGrant rows are
 * function-only: no signed-in user can read another's — or their own). */
type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;

export interface Grant {
  id: string;
  owner: string;
  label?: string | null;
  clientId?: string | null;
  redirectUri?: string | null;
  codeHash?: string | null;
  codeChallenge?: string | null;
  codeExpiresAt?: string | null;
  accessHash?: string | null;
  accessExpiresAt?: string | null;
  refreshHash?: string | null;
  refreshExpiresAt?: string | null;
  cognitoRefreshToken?: string | null;
  lastUsedAt?: string | null;
}
export type GrantPatch = Partial<Omit<Grant, 'id' | 'owner'>>;

export interface GrantClient {
  models: {
    McpGrant: {
      create(input: Omit<Grant, 'id'>): Reply<Grant | null>;
      update(input: { id: string } & GrantPatch): Reply<Grant | null>;
      delete(key: { id: string }): Reply<Grant | null>;
      listMcpGrantByCodeHash(key: { codeHash: string }): Reply<Grant[]>;
      listMcpGrantByAccessHash(key: { accessHash: string }): Reply<Grant[]>;
      listMcpGrantByRefreshHash(key: { refreshHash: string }): Reply<Grant[]>;
      listMcpGrantByOwner(key: { owner: string }): Reply<Grant[]>;
    };
  };
}

const fail = (errors?: readonly { message: string }[]) => {
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '));
};

export async function createGrant(client: GrantClient, input: Omit<Grant, 'id'>): Promise<Grant> {
  const r = await client.models.McpGrant.create(input);
  fail(r.errors);
  if (!r.data) throw new Error('Could not record the grant.');
  return r.data;
}

export async function patchGrant(client: GrantClient, id: string, patch: GrantPatch) {
  fail((await client.models.McpGrant.update({ id, ...patch })).errors);
}

export const byCode = async (client: GrantClient, codeHash: string) =>
  (await client.models.McpGrant.listMcpGrantByCodeHash({ codeHash })).data[0] ?? null;
export const byAccess = async (client: GrantClient, accessHash: string) =>
  (await client.models.McpGrant.listMcpGrantByAccessHash({ accessHash })).data[0] ?? null;
export const byRefresh = async (client: GrantClient, refreshHash: string) =>
  (await client.models.McpGrant.listMcpGrantByRefreshHash({ refreshHash })).data[0] ?? null;
