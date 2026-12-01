import { describe, expect, it } from 'vitest';
import { attachmentsOnce } from './imapAttachments';
import type { ImapSession } from './imapSession';

const raw = (withFile: boolean) =>
  Buffer.from(
    [
      'From: a@b.co',
      'Content-Type: multipart/mixed; boundary="B"',
      '',
      '--B',
      'Content-Type: text/plain',
      '',
      'hello',
      ...(withFile
        ? [
            '--B',
            'Content-Type: image/png; name="p.png"',
            'Content-Disposition: attachment; filename="p.png"',
            '',
            'img',
          ]
        : []),
      '--B--',
      '',
    ].join('\r\n'),
  );

describe('imap attachmentsOnce', () => {
  it('opens each folder once, finds by Message-ID or uid, parses, and marks the gone as none', async () => {
    const opened: string[] = [];
    const c = {
      mailboxOpen: async (p: string) => {
        opened.push(p);
        return { exists: 3 };
      },
      search: async (q: { header?: Record<string, string> }) =>
        q.header?.['message-id'] === '<has@x>' ? [5] : [],
      fetchAll: async (range: number[]) =>
        range[0] === 5
          ? [{ uid: 5, source: raw(true) }]
          : range[0] === 9
            ? [{ uid: 9, source: raw(false) }]
            : [],
    } as Partial<ImapSession> as ImapSession;
    const out = await attachmentsOnce(
      c,
      [
        { externalId: '<has@x>', place: { archived: false, folder: null } },
        { externalId: 'uid:9', place: { archived: false, folder: 'Receipts' } },
        { externalId: '<gone@x>', place: { archived: true, folder: null } },
        { externalId: 'uid:0', place: { archived: false, folder: null } },
      ],
      'Archive',
    );
    expect(opened).toEqual(['INBOX', 'Receipts', 'Archive']);
    expect(out.get('<has@x>')).toBe('[{"name":"p.png","size":3,"mime":"image/png","part":"0"}]');
    expect(out.get('uid:9')).toBe('[]');
    expect(out.get('<gone@x>')).toBe('[]');
    expect(out.get('uid:0')).toBe('[]');
  });
});
