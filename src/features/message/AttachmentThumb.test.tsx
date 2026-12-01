import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Attachment } from './attachmentList';
import { AttachmentThumb } from './AttachmentThumb';

const calls = vi.hoisted(() => [] as boolean[]);
const link = vi.hoisted(() => ({ data: 'https://s3/signed' as string | undefined }));
vi.mock('./attachmentApi', () => ({
  useAttachmentLink: (_id: string, _file: Attachment, enabled: boolean) => {
    calls.push(enabled);
    return { data: enabled ? link.data : undefined };
  },
}));

const photo = { key: 'k', name: 'a.jpg', mime: 'image/jpeg', size: 10, part: '1' };
const doc = { key: 'k', name: 'a.pdf', mime: 'application/pdf', size: 10, part: '2' };

describe('AttachmentThumb', () => {
  it('shows the picture itself when it is one', () => {
    render(<AttachmentThumb messageId="m1" file={photo} preview />);
    expect(screen.getByTestId('attachment-thumb')).toHaveAttribute('src', 'https://s3/signed');
  });

  it('names anything that is not a picture, and never fetches for it', () => {
    calls.length = 0;
    render(<AttachmentThumb messageId="m1" file={doc} preview={false} />);
    expect(screen.queryByTestId('attachment-thumb')).toBeNull();
    expect(calls).toEqual([false]);
  });

  it('falls back to the glyph when the bytes will not load', () => {
    render(<AttachmentThumb messageId="m1" file={photo} preview />);
    fireEvent.error(screen.getByTestId('attachment-thumb'));
    expect(screen.queryByTestId('attachment-thumb')).toBeNull();
  });
});
