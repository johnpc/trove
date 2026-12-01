import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KindNote, KindSegment } from './KindFilter';
import { pickedKind } from './kinds';

describe('KindSegment', () => {
  it('offers all four views, in order', () => {
    render(<KindSegment kind="all" onKind={vi.fn()} />);
    expect(screen.getAllByTestId(/^kind-/).map((b) => b.textContent)).toEqual([
      'All',
      'Unread',
      'Kept',
      'Seen',
    ]);
  });

  it('reads a change as a view, and anything unknown as All', () => {
    expect(pickedKind('kept')).toBe('kept');
    expect(pickedKind('seen')).toBe('seen');
    expect(pickedKind('nonsense')).toBe('all');
    expect(pickedKind(undefined)).toBe('all');
    expect(pickedKind(null)).toBe('all');
  });
});

describe('KindNote', () => {
  it('says nothing while everything is shown', () => {
    const { container } = render(<KindNote kind="all" onKind={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('names the filter that is on, and Show all clears it', () => {
    const onKind = vi.fn();
    render(<KindNote kind="unread" onKind={onKind} />);
    expect(screen.getByTestId('kind-note')).toHaveTextContent('Showing unread only');
    fireEvent.click(screen.getByTestId('kind-note-all'));
    expect(onKind).toHaveBeenCalledWith('all');
  });
});
