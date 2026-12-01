import { describe, expect, it, vi } from 'vitest';
import type { S3Client } from '@aws-sdk/client-s3';
import { decodeOutgoing, dropOutgoing, fetchOutgoing } from './outgoing';

const file = { key: 'outgoing/id/1-a.txt', name: 'a.txt', mime: 'text/plain', size: 2 };

describe('outgoing', () => {
  it('reads the argument, keeping only well-formed files under outgoing/', () => {
    expect(decodeOutgoing(JSON.stringify([file]))).toEqual([file]);
    expect(decodeOutgoing(JSON.stringify([{ ...file, key: 'attachments/x' }]))).toEqual([]);
    expect(decodeOutgoing(JSON.stringify([{ name: 'a' }]))).toEqual([]);
    expect(decodeOutgoing('nope')).toEqual([]);
    expect(decodeOutgoing(null)).toEqual([]);
  });

  it('fetches each file as the MIME builder takes it, and drops them after', async () => {
    const send = vi.fn(async (cmd: { input: { Key?: string } }) =>
      cmd.constructor.name === 'GetObjectCommand'
        ? { Body: { transformToByteArray: async () => new Uint8Array([104, 105]) } }
        : {},
    );
    const s3 = { send } as Partial<S3Client> as S3Client;
    const got = await fetchOutgoing([file], s3, 'b');
    expect(got).toEqual([
      { filename: 'a.txt', content: Buffer.from('hi'), contentType: 'text/plain' },
    ]);
    await dropOutgoing([file], s3, 'b');
    expect(send.mock.calls.map(([c]) => c.constructor.name)).toEqual([
      'GetObjectCommand',
      'DeleteObjectCommand',
    ]);
  });

  it('says which file is gone when the bucket has nothing', async () => {
    const s3 = { send: async () => ({ Body: undefined }) } as Partial<S3Client> as S3Client;
    await expect(fetchOutgoing([file], s3, 'b')).rejects.toThrow('a.txt is no longer there');
  });
});
