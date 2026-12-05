import { PutObjectCommand, S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Attachment } from './attachments';

const HOUR = 60 * 60;

/** The bucket the storage resource gave this function (see storage/resource.ts). */
export const bucketName = (env: NodeJS.ProcessEnv = process.env) => {
  const name = env.TROVE_ATTACHMENTS_BUCKET_NAME;
  if (!name) throw new Error('No attachments bucket is configured.');
  return name;
};

/** Writes the bytes under `key` with the file's own type and name, and signs
 * a link good for an hour. The bucket's lifecycle rule takes the object away. */
export async function park(
  key: string,
  file: Attachment,
  bytes: Buffer,
  s3: S3Client = new S3Client({}),
  bucket: string = bucketName(),
): Promise<string> {
  const disposition = `inline; filename="${file.name.replace(/["\\]/g, '_')}"`;
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: file.mime,
      ContentDisposition: disposition,
    }),
  );
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: HOUR });
}

/** A message's HTML, parked for the reader to fetch. Stored as a text download,
 * never as text/html: opened straight from the link it cannot render (and run)
 * a sender's markup on the bucket's origin; the app renders it, sanitized. */
export async function parkHtml(
  key: string,
  html: string,
  s3: S3Client = new S3Client({}),
  bucket: string = bucketName(),
): Promise<string> {
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: html,
      ContentType: 'text/plain; charset=utf-8',
      ContentDisposition: 'attachment; filename="message.txt"',
    }),
  );
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: HOUR });
}

/** A demo mailbox's attachment: a one-line text file that says so. */
export const sample = async (file: Attachment): Promise<string> =>
  `data:text/plain;charset=utf-8,${encodeURIComponent(
    `${file.name}\n\nThis is a demo mailbox; a connected one opens the real file here.`,
  )}`;
