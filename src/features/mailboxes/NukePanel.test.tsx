import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import type { NukeState } from '../../state/nuke';
import { NukePanel } from './NukePanel';
import type { useNuke } from './useNuke';

const nukeWith = (
  state: NukeState,
  count = 2,
  cutoff: string | null = '2026-11-23T00:00:00Z',
): ReturnType<typeof useNuke> => ({
  state,
  cutoff,
  summary: cutoff ? { count, keptStays: 0 } : null,
  count,
  setPreset: vi.fn(),
  setDate: vi.fn(),
  ask: vi.fn(),
  cancel: vi.fn(),
  confirm: vi.fn(),
});

const picking: NukeState = { status: 'picking', preset: 'week', date: null };

describe('NukePanel', () => {
  it('previews the count and asks on tap', () => {
    const nuke = nukeWith(picking);
    render(<NukePanel nuke={nuke} />);
    expect(screen.getByTestId('nuke-preview')).toHaveTextContent(
      '2 messages in this mailbox arrived more than a week ago and would go.',
    );
    fireEvent.click(screen.getByTestId('nuke-run'));
    expect(nuke.ask).toHaveBeenCalled();
    expect(screen.getByTestId('nuke-run')).toHaveTextContent('Archive 2 messages');
  });

  it('shows the date field for the Date preset and relays edits', () => {
    const nuke = nukeWith({ status: 'picking', preset: 'date', date: null }, 0, null);
    render(<NukePanel nuke={nuke} />);
    expect(screen.getByTestId('nuke-preview')).toHaveTextContent('Pick a date');
    expect(screen.getByTestId('nuke-run')).toHaveProperty('disabled', true);
    expect(screen.getByTestId('nuke-date')).toHaveAttribute('max');
    fireEvent.change(screen.getByTestId('nuke-date'), { target: { value: '2026-11-23' } });
    expect(nuke.setDate).toHaveBeenCalledWith('2026-11-23');
  });

  it('clearing the date hands back null', () => {
    const nuke = nukeWith({ status: 'picking', preset: 'date', date: '2026-11-23' }, 1);
    render(<NukePanel nuke={nuke} />);
    fireEvent.change(screen.getByTestId('nuke-date'), { target: { value: '' } });
    expect(nuke.setDate).toHaveBeenCalledWith(null);
  });

  it('reports running, done and failed states', () => {
    const { rerender } = render(
      <NukePanel nuke={nukeWith({ status: 'running', preset: 'week', date: null })} />,
    );
    expect(screen.getByTestId('nuke-run')).toHaveTextContent('Archiving…');
    rerender(
      <NukePanel nuke={nukeWith({ status: 'done', preset: 'week', date: null, archived: 1 })} />,
    );
    expect(screen.getByTestId('nuke-done')).toHaveTextContent('Archived 1 message');
    expect(screen.queryByTestId('nuke-preview')).toBeNull();
    rerender(
      <NukePanel nuke={nukeWith({ status: 'failed', preset: 'week', date: null, error: 'x' })} />,
    );
    expect(screen.getByTestId('nuke-error')).toHaveTextContent('x');
  });
});
