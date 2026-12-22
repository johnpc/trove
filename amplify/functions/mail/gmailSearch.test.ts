import { describe, expect, it } from 'vitest';
import { gmailHits, gmailPlace } from './gmailSearch';
import type { Call } from './gmail';

describe('gmailPlace', () => {
  it('reads where Gmail has a message from its labels', () => {
    expect(gmailPlace(['INBOX', 'UNREAD', 'Label_3'])).toEqual({ archived: false, folder: null });
    expect(gmailPlace(['Label_3', 'IMPORTANT'])).toEqual({ archived: false, folder: 'Label_3' });
    expect(gmailPlace(['SENT'])).toEqual({ archived: false, folder: 'SENT' });
    expect(gmailPlace(['CATEGORY_PROMOTIONS', 'UNREAD'])).toEqual({ archived: true, folder: null });
    expect(gmailPlace(undefined)).toEqual({ archived: true, folder: null });
  });
});

describe('gmailHits', () => {
  it("asks Gmail's search, and a hit loads the full message with its place", async () => {
    const paths: string[] = [];
    const call: Call = async <T>(path: string) => {
      paths.push(path);
      if (path.startsWith('/messages?')) return { messages: [{ id: 'g1' }, { id: 'g2' }] } as T;
      return {
        id: 'g1',
        labelIds: ['Label_7'],
        internalDate: '1700000000000',
        payload: {
          headers: [
            { name: 'From', value: 'Mom <mom@family.demo>' },
            { name: 'Subject', value: "Grandma's pie" },
          ],
          mimeType: 'text/plain',
          body: { data: Buffer.from('Two sticks of butter.').toString('base64') },
        },
      } as T;
    };
    const hits = await gmailHits(call, ['grandma', 'pie'], 25);
    expect(hits.map((h) => h.externalId)).toEqual(['g1', 'g2']);
    expect(paths[0]).toBe(
      `/messages?q=${encodeURIComponent('grandma pie -in:spam -in:trash -in:drafts')}&maxResults=25`,
    );
    const loaded = await hits[0].load();
    expect(paths[1]).toBe('/messages/g1?format=full');
    expect(loaded.place).toEqual({ archived: false, folder: 'Label_7' });
    expect(loaded.message.subject).toBe("Grandma's pie");
    expect(loaded.message.body).toContain('Two sticks of butter');
  });
});
