import { describe, expect, it } from 'vitest';
import { documentOutline, documentTextOutline, imageOutline } from 'ionicons/icons';
import { attachmentsOf, formatBytes, iconFor } from './attachmentList';

describe('attachmentList', () => {
  it('reads the row text and shrugs at none', () => {
    expect(attachmentsOf({ attachments: null })).toEqual([]);
    expect(
      attachmentsOf({
        attachments: '[{"name":"a.pdf","size":1,"mime":"application/pdf","part":"x"}]',
      }),
    ).toHaveLength(1);
  });
  it('sizes like Mail', () => {
    expect(formatBytes(96)).toBe('96 bytes');
    expect(formatBytes(412 * 1024)).toBe('412 KB');
    expect(formatBytes(2.3 * 1024 * 1024)).toBe('2.3 MB');
  });
  it('picks a glyph by kind', () => {
    expect(iconFor('image/jpeg')).toBe(imageOutline);
    expect(iconFor('application/pdf')).toBe(documentTextOutline);
    expect(iconFor('application/zip')).toBe(documentOutline);
  });
});
