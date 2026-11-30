import type { NukePreset } from '../../state/nuke';
import type { InboxMessage } from '../inbox/triage';

export const NUKE_PRESETS: { key: NukePreset; label: string }[] = [
  { key: 'day', label: 'A day' },
  { key: 'week', label: 'A week' },
  { key: 'month', label: 'A month' },
  { key: 'date', label: 'Date' },
];

const DAY_MS = 86_400_000;

/** The cutoff instant for a choice: now minus the preset, or the start of the
 * chosen calendar day (local). Null while a date is still to be picked. */
export function nukeCutoff(
  preset: NukePreset,
  date: string | null,
  now: Date = new Date(),
): string | null {
  if (preset === 'date') {
    if (!date) return null;
    const local = new Date(`${date}T00:00:00`);
    return Number.isNaN(local.getTime()) ? null : local.toISOString();
  }
  const days = preset === 'day' ? 1 : preset === 'week' ? 7 : 30;
  return new Date(now.getTime() - days * DAY_MS).toISOString();
}

const hits = (mailboxId: string, cutoffIso: string) => (m: InboxMessage) =>
  m.mailboxId === mailboxId && m.receivedAt < cutoffIso;

/** How many inbox rows of one mailbox the clean-up would take. */
export const countBefore = (list: InboxMessage[], mailboxId: string, cutoffIso: string) =>
  list.filter(hits(mailboxId, cutoffIso)).length;

/** The inbox split by the clean-up: rows it takes (stamped archived) and the rest. */
export function splitByNuke(
  list: InboxMessage[],
  mailboxId: string,
  cutoffIso: string,
  archivedAt: string,
): { taken: InboxMessage[]; left: InboxMessage[] } {
  const hit = hits(mailboxId, cutoffIso);
  return {
    taken: list.filter(hit).map((m) => ({ ...m, archivedAt })),
    left: list.filter((m) => !hit(m)),
  };
}

/** The preview line under the picker. */
export function nukePreview(cutoffIso: string | null, count: number): string {
  if (!cutoffIso) return 'Pick a date to see what this would archive.';
  const n = count === 1 ? '1 message' : `${count} messages`;
  return `${n} in this inbox arrived before ${cutoffDateLabel(cutoffIso)}.`;
}

export const nukeButtonLabel = (count: number): string =>
  count === 1 ? 'Archive 1 message' : `Archive ${count} messages`;

export const nukeDoneLabel = (count: number): string =>
  count === 1 ? 'Archived 1 message' : `Archived ${count} messages`;

/** "Nov 23, 2026" for the preview line. */
export const cutoffDateLabel = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
