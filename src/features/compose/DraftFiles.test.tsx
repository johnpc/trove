import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DraftFiles } from './DraftFiles';

const files = [
  { key: 'k1', name: 'a.pdf', mime: 'application/pdf', size: 2048 },
  { key: 'k2', name: 'b.jpg', mime: 'image/jpeg', size: 10 },
];

describe('DraftFiles', () => {
  it('mounts nothing with no files', () => {
    render(<DraftFiles files={[]} onDrop={vi.fn()} />);
    expect(screen.queryByTestId('draft-files')).toBeNull();
  });
  it('names each file with its size and takes one back off', () => {
    const onDrop = vi.fn();
    render(<DraftFiles files={files} onDrop={onDrop} />);
    expect(screen.getAllByTestId('draft-file').map((f) => f.textContent)).toEqual([
      'a.pdf2 KB',
      'b.jpg10 bytes',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Remove b.jpg' }));
    expect(onDrop).toHaveBeenCalledWith('k2');
  });
});
