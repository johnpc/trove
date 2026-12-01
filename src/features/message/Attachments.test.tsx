import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { InboxMessage } from '../inbox/triage';
import { Attachments } from './Attachments';

const mutate = vi.fn();
const link = vi.hoisted(() => ({ data: undefined as string | undefined }));
vi.mock('./attachmentApi', () => ({
  useOpenAttachment: () => ({ mutate }),
  useAttachmentLink: () => ({ data: link.data }),
}));

const msg = (attachments: string | null) =>
  ({ id: 'm1', attachments }) as Partial<InboxMessage> as InboxMessage;
const TWO =
  '[{"name":"a.jpg","size":2048,"mime":"image/jpeg","part":"1"},{"name":"b.pdf","size":10,"mime":"application/pdf","part":"2"}]';

describe('Attachments', () => {
  it('mounts nothing without files', () => {
    render(<Attachments m={msg(null)} />);
    expect(screen.queryByTestId('message-attachments')).toBeNull();
  });
  it('lists each file with its size and opens one on tap', () => {
    render(<Attachments m={msg(TWO)} />);
    const files = screen.getAllByTestId('message-attachment');
    expect(files.map((f) => f.textContent)).toEqual(['a.jpg2 KB', 'b.pdf10 bytes']);
    fireEvent.click(files[1]);
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'b.pdf' }),
      expect.anything(),
    );
  });
  it('shows every file that is opening, not only the last tapped, and settles each', () => {
    mutate.mockClear();
    render(<Attachments m={msg(TWO)} />);
    const [a, b] = screen.getAllByTestId('message-attachment');
    fireEvent.click(a);
    fireEvent.click(b);
    expect(a).toHaveTextContent('Opening…');
    expect(b).toHaveTextContent('Opening…');
    expect(a).toBeDisabled();
    // A second tap on a file mid-flight is not a second open.
    fireEvent.click(a);
    expect(mutate).toHaveBeenCalledTimes(2);
    act(() => mutate.mock.calls[0][1].onSettled());
    expect(a).not.toBeDisabled();
    expect(a).toHaveTextContent('2 KB');
    expect(b).toHaveTextContent('Opening…');
  });

  it('shows an image as itself and names everything else', () => {
    link.data = 'https://s3/signed/a.jpg';
    render(<Attachments m={msg(TWO)} />);
    const [image, pdf] = screen.getAllByTestId('message-attachment');
    expect(image.querySelector('[data-testid="attachment-thumb"]')).toHaveAttribute(
      'src',
      'https://s3/signed/a.jpg',
    );
    // A PDF is not previewable: it keeps its glyph.
    expect(pdf.querySelector('[data-testid="attachment-thumb"]')).toBeNull();
    link.data = undefined;
  });
});
