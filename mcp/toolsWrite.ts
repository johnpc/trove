/** The tools that change something: a triage verb on messages, and a send.
 * Named as verbs so a caller means them; each is the app's own write. */
import * as api from './apiWrite';
import type { Ctx } from './tools';

export type Verb = 'archive' | 'restore' | 'keep' | 'unkeep' | 'read' | 'unread';
const PATCH: Record<Verb, (now: string) => Record<string, string | boolean | null>> = {
  archive: (now) => ({ archivedAt: now }),
  restore: () => ({ archivedAt: null }),
  keep: () => ({ kept: true }),
  unkeep: () => ({ kept: false }),
  read: () => ({ read: true }),
  unread: () => ({ read: false }),
};
/** One triage verb on each message; the sync mirrors it to the provider. */
export async function triage({ gql }: Ctx, args: { ids: string[]; verb: Verb }): Promise<string> {
  const now = new Date().toISOString();
  for (const id of args.ids) await api.patch(gql, id, PATCH[args.verb](now));
  return `${args.verb}: ${args.ids.length} message${args.ids.length === 1 ? '' : 's'}.`;
}

export async function sendMail({ gql }: Ctx, args: api.Outgoing): Promise<string> {
  await api.send(gql, args);
  return `Sent to ${args.to}${args.cc ? ` (cc ${args.cc})` : ''}: ${args.subject}`;
}
