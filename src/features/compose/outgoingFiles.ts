/** The files a draft will send: named in the draft as JSON text, their bytes
 * already in the storage bucket under `outgoing/`. */
export interface OutgoingFile {
  key: string;
  name: string;
  mime: string;
  size: number;
}

/** What a mail provider will carry. Gmail and most IMAP hosts stop at 25 MB
 * for the whole message, so the files are held well under it. */
const MAX_TOTAL = 20 * 1024 * 1024;

export const encodeFiles = (files: readonly OutgoingFile[]): string =>
  files.length ? JSON.stringify(files) : '';

export function decodeFiles(text: string | null | undefined): OutgoingFile[] {
  if (!text) return [];
  try {
    const parsed = JSON.parse(text) as Partial<OutgoingFile>[] | null;
    return Array.isArray(parsed) ? parsed.filter(isFile) : [];
  } catch {
    return [];
  }
}

const isFile = (v: Partial<OutgoingFile> | null): v is OutgoingFile =>
  typeof v === 'object' &&
  v !== null &&
  typeof v.key === 'string' &&
  typeof v.name === 'string' &&
  typeof v.mime === 'string' &&
  typeof v.size === 'number';

export const totalSize = (files: readonly OutgoingFile[]) => files.reduce((n, f) => n + f.size, 0);

/** Why these files cannot go, in the writer's words; null when they can. */
export function filesProblem(files: readonly OutgoingFile[]): string | null {
  const over = totalSize(files) - MAX_TOTAL;
  if (over <= 0) return null;
  return `Those files are ${Math.ceil(over / (1024 * 1024))} MB over what mail can carry.`;
}

/** Where one file goes: the draft's own folder, the name kept for the header.
 * `{entity_id}` is filled by Amplify with the writer's identity id. */
export const fileKey = (draftId: string, name: string, at = Date.now()) =>
  `outgoing/{entity_id}/${draftId}/${at}-${name.replace(/[^\w.-]+/g, '_')}`;
