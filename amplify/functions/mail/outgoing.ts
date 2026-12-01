/** Files a draft sends along: the client puts them under `outgoing/` in the
 * storage bucket and names them in `sendMail(attachments)`; the send reads the
 * bytes, hands them to the MIME builder, and clears them once the mail is gone. */
import { DeleteObjectCommand, GetObjectCommand, S3Client } from '@aws-sdk/client-s3';

export interface OutgoingFile {
  key: string;
  name: string;
  mime: string;
  size: number;
}

/** A file as the MIME builder takes it. */
export interface MailFile {
  filename: string;
  content: Buffer;
  contentType: string;
}

const isOutgoing = (v: Partial<OutgoingFile> | null): v is OutgoingFile =>
  typeof v === 'object' &&
  v !== null &&
  typeof v.key === 'string' &&
  v.key.startsWith('outgoing/') &&
  typeof v.name === 'string' &&
  typeof v.mime === 'string' &&
  typeof v.size === 'number';

/** The argument's text back into a list; anything malformed, or a key outside
 * `outgoing/`, is not a file we send. */
export function decodeOutgoing(text: string | null | undefined): OutgoingFile[] {
  if (!text) return [];
  try {
    const parsed = JSON.parse(text) as Partial<OutgoingFile>[] | null;
    return Array.isArray(parsed) ? parsed.filter(isOutgoing) : [];
  } catch {
    return [];
  }
}

/** The bytes of each file, from the bucket. */
export async function fetchOutgoing(
  files: readonly OutgoingFile[],
  s3: S3Client,
  bucket: string,
): Promise<MailFile[]> {
  const out: MailFile[] = [];
  for (const f of files) {
    // S3's NoSuchKey (a draft's week ran out, or it was removed) reads as the
    // file, by name, not as a key.
    const got = await s3
      .send(new GetObjectCommand({ Bucket: bucket, Key: f.key }))
      .catch(() => null);
    const bytes = await got?.Body?.transformToByteArray();
    if (!bytes) throw new Error(`The attachment ${f.name} is no longer there.`);
    out.push({ filename: f.name, content: Buffer.from(bytes), contentType: f.mime });
  }
  return out;
}

/** Sent: the files have left with the message; nothing to keep. Best effort. */
export async function dropOutgoing(files: readonly OutgoingFile[], s3: S3Client, bucket: string) {
  for (const f of files)
    await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: f.key })).catch(() => undefined);
}
