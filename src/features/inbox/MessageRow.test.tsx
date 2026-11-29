import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { MessageRow } from './MessageRow';

const renderRow = (props: Partial<Parameters<typeof MessageRow>[0]> = {}) => {
  const base = {
    message: makeMessage(),
    known: false,
    observe: vi.fn(),
    onToggleKept: vi.fn(),
    onArchive: vi.fn(),
  };
  const all = { ...base, ...props };
  render(
    <MemoryRouter>
      <MessageRow {...all} />
    </MemoryRouter>,
  );
  return all;
};

describe('MessageRow', () => {
  it('renders sender, subject, and hands its element to the observer', () => {
    const p = renderRow({ message: makeMessage({ fromName: 'Mom', subject: 'Photos' }) });
    expect(screen.getByTestId('row-from')).toHaveTextContent('Mom');
    expect(screen.getByTestId('row-subject')).toHaveTextContent('Photos');
    expect(p.observe).toHaveBeenCalled();
    expect(screen.getByTestId('message-row')).toHaveClass('row--fresh');
  });

  it('dims rows the sweep will take and badges kept rows', () => {
    renderRow({ message: makeMessage({ seen: true }) });
    expect(screen.getByTestId('message-row')).toHaveClass('row--read');
    expect(screen.queryByTestId('row-kept-badge')).toBeNull();
  });

  it('explains a default keep from a known sender', () => {
    renderRow({ message: makeMessage({ kept: true }), known: true });
    expect(screen.getByTestId('row-kept-badge')).toHaveTextContent('you’ve emailed them');
    expect(screen.getByTestId('message-row')).toHaveClass('row--kept');
  });

  it('keep button + sliding options call back with the id', () => {
    const m = makeMessage({ kept: true });
    const p = renderRow({ message: m });
    fireEvent.click(screen.getByTestId('row-keep'));
    expect(p.onToggleKept).toHaveBeenCalledWith(m.id);
    fireEvent.click(screen.getByTestId('row-keep-option'));
    expect(p.onToggleKept).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('row-keep-option')).toHaveTextContent('Unkeep');
    fireEvent.click(screen.getByTestId('row-archive-option'));
    expect(p.onArchive).toHaveBeenCalledWith(m.id);
  });
});
