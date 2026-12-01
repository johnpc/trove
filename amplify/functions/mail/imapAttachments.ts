import { simpleParser } from 'mailparser';
import { encodeAttachments, imapAttachments } from './attachments';
import type { ImapSession } from './imapSession';
import type { AttachmentLookup } from './types';

/** The one UID for a Message-ID in the open folder (or the uid: fallback id). */
async function uidOf(c: ImapSession, externalId: string): Promise<number | null> {
  if (externalId.startsWith('uid:')) return Number(externalId.slice(4)) || null;
  const found = await c.search({ header: { 'message-id': externalId } }, { uid: true });
  return found && found.length ? found[0] : null;
}

/** The files on messages pulled before attachments were kept. IMAP has no
 * cheap structure read that maps onto mailparser's indexes, so each message
 * is read where the provider holds it and parsed; one gone from there has none. */
export async function attachmentsOnce(
  c: ImapSession,
  rows: readonly AttachmentLookup[],
  archiveFolder: string,
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const folderOf = (r: AttachmentLookup) =>
    r.place.archived ? archiveFolder : (r.place.folder ?? 'INBOX');
  const folders = new Set(rows.map(folderOf));
  for (const folder of folders) {
    await c.mailboxOpen(folder);
    for (const r of rows.filter((x) => folderOf(x) === folder)) {
      const uid = await uidOf(c, r.externalId);
      const [fetched] = uid
        ? await c.fetchAll([uid], { uid: true, source: true }, { uid: true })
        : [];
      if (!fetched?.source) {
        out.set(r.externalId, '[]');
        continue;
      }
      const mail = await simpleParser(fetched.source);
      out.set(r.externalId, encodeAttachments(imapAttachments(mail.attachments)));
    }
  }
  return out;
}
