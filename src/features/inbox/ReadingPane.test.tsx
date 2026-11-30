import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import type { InboxMessage } from './triage';

const view = vi.hoisted(() => ({
  message: null as InboxMessage | null,
  status: 'ready' as 'loading' | 'error' | 'empty' | 'ready',
  refetch: vi.fn(),
  keep: vi.fn(),
  archive: vi.fn(),
}));
vi.mock('../message/useMessageView', () => ({ useMessageView: () => view }));
import { ReadingPane } from './ReadingPane';

describe('ReadingPane', () => {
  beforeEach(() => vi.clearAllMocks());

  it('invites a pick when nothing is open', () => {
    render(<ReadingPane id={null} onClose={vi.fn()} />);
    expect(screen.getByTestId('pane-empty')).toHaveTextContent('Nothing open');
  });

  it('shows the open message with its actions', () => {
    view.message = makeMessage({ subject: 'Hello there', kept: true });
    render(<ReadingPane id="m1" onClose={vi.fn()} />);
    expect(screen.getByTestId('message-subject')).toHaveTextContent('Hello there');
    expect(screen.getByTestId('detail-keep')).toHaveTextContent('Kept');
    fireEvent.click(screen.getByTestId('detail-archive'));
    expect(view.archive).toHaveBeenCalled();
  });
});
