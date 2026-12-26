/** An in-memory McpGrant table for tests: the same calls the data client offers. */
import type { Grant, GrantClient, GrantPatch } from './grants';

export function fakeGrants(seed: Grant[] = []) {
  const rows: Grant[] = [...seed];
  let n = 0;
  const reply = <T>(data: T) => Promise.resolve({ data });
  const by = (key: keyof Grant, value: string) => reply(rows.filter((r) => r[key] === value));
  const client: GrantClient = {
    models: {
      McpGrant: {
        create: (input) => {
          const row = { id: `g${(n += 1)}`, ...input };
          rows.push(row);
          return reply(row);
        },
        update: ({ id, ...patch }: { id: string } & GrantPatch) => {
          const row = rows.find((r) => r.id === id);
          if (row) Object.assign(row, patch);
          return reply(row ?? null);
        },
        delete: ({ id }) => {
          const i = rows.findIndex((r) => r.id === id);
          const [gone] = i >= 0 ? rows.splice(i, 1) : [null];
          return reply(gone);
        },
        listMcpGrantByCodeHash: ({ codeHash }) => by('codeHash', codeHash),
        listMcpGrantByAccessHash: ({ accessHash }) => by('accessHash', accessHash),
        listMcpGrantByRefreshHash: ({ refreshHash }) => by('refreshHash', refreshHash),
        listMcpGrantByOwner: ({ owner }) => by('owner', owner),
      },
    },
  };
  return { client, rows };
}
