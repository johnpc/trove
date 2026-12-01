import { describe, expect, it } from 'vitest';
import {
  decodeAttachments,
  encodeAttachments,
  gmailAttachments,
  imapAttachments,
} from './attachments';

describe('attachments', () => {
  it('lists Gmail file parts at any depth, skipping text parts', () => {
    const list = gmailAttachments({
      mimeType: 'multipart/mixed',
      parts: [
        { mimeType: 'text/plain', body: { data: 'aGk=' } },
        {
          mimeType: 'multipart/related',
          parts: [
            { mimeType: 'image/png', filename: 'logo.png', body: { attachmentId: 'A1', size: 10 } },
          ],
        },
        { mimeType: 'application/pdf', filename: 'deck.pdf', body: { attachmentId: 'A2' } },
      ],
    });
    expect(list).toEqual([
      { name: 'logo.png', size: 10, mime: 'image/png', part: 'A1' },
      { name: 'deck.pdf', size: 0, mime: 'application/pdf', part: 'A2' },
    ]);
    expect(gmailAttachments(undefined)).toEqual([]);
  });

  it('indexes IMAP attachments and names the nameless', () => {
    expect(
      imapAttachments([
        { filename: 'a.jpg', contentType: 'image/jpeg', size: 5 },
        { contentType: '', size: 1 },
      ]),
    ).toEqual([
      { name: 'a.jpg', size: 5, mime: 'image/jpeg', part: '0' },
      { name: 'attachment-2', size: 1, mime: 'application/octet-stream', part: '1' },
    ]);
  });

  it('round-trips through the row text and reads junk as none', () => {
    const list = [{ name: 'a', size: 1, mime: 'x/y', part: 'p' }];
    expect(decodeAttachments(encodeAttachments(list))).toEqual(list);
    expect(encodeAttachments([])).toBe('[]');
    expect(decodeAttachments(null)).toEqual([]);
    expect(decodeAttachments('not json')).toEqual([]);
    expect(decodeAttachments('[{"name":1}]')).toEqual([]);
    expect(decodeAttachments('{"a":1}')).toEqual([]);
  });
});
