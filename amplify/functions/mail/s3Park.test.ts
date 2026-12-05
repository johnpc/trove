import { describe, expect, it, vi } from 'vitest';
import type { S3Client } from '@aws-sdk/client-s3';
import { bucketName, park, parkHtml, sample } from './s3Park';

vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: async (_c: object, cmd: { input: { Bucket: string; Key: string } }) =>
    `https://${cmd.input.Bucket}/${cmd.input.Key}?signed`,
}));

const FILE = { name: 'a "quoted".pdf', size: 1, mime: 'application/pdf', part: 'p' };

describe('s3Park', () => {
  it('names the bucket from the storage env, or says none is set', () => {
    expect(bucketName({ TROVE_ATTACHMENTS_BUCKET_NAME: 'b' })).toBe('b');
    expect(() => bucketName({})).toThrow('No attachments bucket');
  });

  it('puts the bytes with type and name, then signs a link', async () => {
    const send = vi.fn(async (_cmd: { input: Record<string, string | Buffer> }) => ({}));
    const url = await park(
      'attachments/k',
      FILE,
      Buffer.from('x'),
      { send } as Partial<S3Client> as S3Client,
      'bkt',
    );
    const put = send.mock.calls[0][0];
    expect(put.input).toMatchObject({
      Bucket: 'bkt',
      Key: 'attachments/k',
      ContentType: 'application/pdf',
      ContentDisposition: 'inline; filename="a _quoted_.pdf"',
    });
    expect(url).toBe('https://bkt/attachments/k?signed');
  });

  it('parks HTML as a text download (never text/html on the bucket origin) and signs a link', async () => {
    const send = vi.fn(async (_cmd: { input: Record<string, string | Buffer> }) => ({}));
    const url = await parkHtml(
      'attachments/me/m1/html/body.txt',
      '<p>scans</p>',
      { send } as Partial<S3Client> as S3Client,
      'bkt',
    );
    expect(send.mock.calls[0][0].input).toMatchObject({
      Body: '<p>scans</p>',
      ContentType: 'text/plain; charset=utf-8',
      ContentDisposition: 'attachment; filename="message.txt"',
    });
    expect(url).toBe('https://bkt/attachments/me/m1/html/body.txt?signed');
  });

  it('a demo file is a data link that says so', async () => {
    const url = await sample(FILE);
    expect(url.startsWith('data:text/plain')).toBe(true);
    expect(decodeURIComponent(url)).toContain('demo mailbox');
  });
});
