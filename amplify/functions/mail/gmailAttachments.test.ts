import { describe, expect, it } from 'vitest';
import { attachmentsOnce } from './gmailAttachments';

const place = { archived: false, folder: null };

describe('gmail attachmentsOnce', () => {
  it('reads each structure, encodes the files, and treats a 404 as none', async () => {
    const calls: string[] = [];
    const call = (async (path: string) => {
      calls.push(path);
      if (path.startsWith('/messages/gone')) throw new Error('Gmail 404: not found');
      return {
        id: 'x',
        payload: {
          parts: [
            {
              filename: 'a.pdf',
              mimeType: 'application/pdf',
              body: { attachmentId: 'A', size: 2 },
            },
          ],
        },
      };
    }) as <T>(path: string) => Promise<T>;
    const out = await attachmentsOnce(call, [
      { externalId: 'm1', place },
      { externalId: 'gone', place },
    ]);
    expect(out.get('m1')).toBe('[{"name":"a.pdf","size":2,"mime":"application/pdf","part":"A"}]');
    expect(out.get('gone')).toBe('[]');
    expect(calls[0]).toBe('/messages/m1?format=full&fields=payload');
  });

  it('lets any other failure through', async () => {
    const call = (async () => {
      throw new Error('Gmail 500: down');
    }) as <T>() => Promise<T>;
    await expect(attachmentsOnce(call, [{ externalId: 'm', place }])).rejects.toThrow('500');
  });
});
