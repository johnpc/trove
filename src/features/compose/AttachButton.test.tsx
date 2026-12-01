import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AttachButton } from './AttachButton';

describe('AttachButton', () => {
  it('opens the platform picker and hands over what was picked', () => {
    const onPick = vi.fn();
    render(<AttachButton busy={0} onPick={onPick} />);
    const input = screen.getByTestId('compose-file-input');
    const click = vi.spyOn(input, 'click');
    fireEvent.click(screen.getByTestId('compose-attach'));
    expect(click).toHaveBeenCalled();
    const file = new File(['x'], 'a.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onPick).toHaveBeenCalledWith([file]);
  });
  it('counts what is still uploading', () => {
    render(<AttachButton busy={2} onPick={vi.fn()} />);
    expect(screen.getByTestId('compose-attach')).toHaveTextContent('2');
  });
});
