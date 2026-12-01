import type { NukePreset } from '../../state/nuke';
import type { InboxMessage } from '../inbox/triage';

export const NUKE_PRESETS: { key: NukePreset; label: string; ago: string }[] = [
  { key: 'day', label: 'A day', ago: 'more than a day ago' },
  { key: 'week', label: 'A week', ago: 'more than a week ago' },
  { key: 'month', label: 'A month', ago: 'more than a month ago' },
  { key: 'date', label: 'Date', ago: '' },
];

const DAY_MS = 86_400_000;

/** The cutoff instant for a choice: now minus the preset (a calendar month for
 * "A month"), or the start of the chosen day (local). Null until a date is picked. */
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
  if (preset === 'month') {
    const d = new Date(now);
    d.setUTCMonth(d.getUTCMonth() - 1);
    return d.toISOString();
  }
  return new Date(now.getTime() - (preset === 'day' ? 1 : 7) * DAY_MS).toISOString();
}

const before = (m: InboxMessage, cutoffIso: string) =>
  Date.parse(m.receivedAt) < Date.parse(cutoffIso);

export interface NukeSummary {
  /** Rows the clean-up takes. */
  count: number;
  /** Older rows it leaves alone because they are kept. */
  keptStays: number;
}

/** What the clean-up would do to one mailbox's inbox. */
export function nukeSummary(list: InboxMessage[], mailboxId: string, cutoffIso: string) {
  const older = list.filter((m) => m.mailboxId === mailboxId && before(m, cutoffIso));
  const keptStays = older.filter((m) => m.kept).length;
  return { count: older.length - keptStays, keptStays };
}

/** The inbox split by the clean-up: rows it takes (stamped archived) and the rest. */
export function splitByNuke(
  list: InboxMessage[],
  mailboxId: string,
  cutoffIso: string,
  archivedAt: string,
): { taken: InboxMessage[]; left: InboxMessage[] } {
  const hit = (m: InboxMessage) => m.mailboxId === mailboxId && !m.kept && before(m, cutoffIso);
  return {
    taken: list.filter(hit).map((m) => ({ ...m, archivedAt })),
    left: list.filter((m) => !hit(m)),
  };
}

const plural = (n: number, word: string) => (n === 1 ? `1 ${word}` : `${n} ${word}s`);

/** "Nov 23, 2026" for a date cutoff. */
const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

/** The preview line under the picker: a true sentence about this inbox. */
export function nukePreview(
  preset: NukePreset,
  cutoffIso: string | null,
  summary: NukeSummary | null,
): string {
  if (!cutoffIso) return 'Pick a date to see what this would archive.';
  if (!summary) return 'Counting…';
  const when =
    preset === 'date'
      ? `arrived before ${dateLabel(cutoffIso)}`
      : `arrived ${NUKE_PRESETS.find((p) => p.key === preset)?.ago}`;
  const k = summary.keptStays;
  // Two plain sentences, what goes and what stays, with the kept ones named as
  // SEPARATE from the count: "6 would go. 2 kept stay" read as 6 of which 2
  // stay, and "from then stay" was not a sentence anyone writes.
  const kept = k
    ? ` ${plural(k, 'kept message')} from the same time ${k === 1 ? 'is' : 'are'} not counted and ${k === 1 ? 'stays' : 'stay'}.`
    : '';
  if (summary.count === 0) return `Nothing here ${when}.${kept}`;
  return `${plural(summary.count, 'message')} ${when} and would be archived.${kept}`;
}

export const nukeButtonLabel = (count: number): string => `Archive ${plural(count, 'message')}`;
export const nukeDoneLabel = (count: number): string => `Archived ${plural(count, 'message')}`;
