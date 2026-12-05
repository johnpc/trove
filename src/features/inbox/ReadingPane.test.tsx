import { fireEvent, render as renderBare, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { queryWrapper } from '../../test/queryWrapper';
import type { InboxMessage } from './triage';

const view = vi.hoisted(() => ({
  message: null as InboxMessage | null,
  status: 'ready' as 'loading' | 'error' | 'empty' | 'ready',
  refetch: vi.fn(),
  keep: vi.fn(),
  archive: vi.fn(),
  toggleRead: vi.fn(),
  folders: [{ id: 'f1', mailboxId: 'mb1', externalId: 'Receipts', name: 'Receipts' }],
  moveTo: vi.fn(),
  selves: [],
  canReplyAll: false,
}));
vi.mock('../message/useMessageView', () => ({ useMessageView: () => view }));
vi.mock('../message/useConversation', () => ({ useConversation: () => [] }));
import { ReadingPane } from './ReadingPane';

const props = { onArchived: vi.fn(), onRestore: vi.fn(), current: true };
/** The pane identifies an open by the history entry it happened on. */
const render = (ui: React.ReactElement) =>
  renderBare(<MemoryRouter>{ui}</MemoryRouter>, { wrapper: queryWrapper() });

describe('ReadingPane', () => {
  beforeEach(() => vi.clearAllMocks());

  it('invites a pick when nothing is open', () => {
    render(<ReadingPane id={null} status={null} {...props} />);
    expect(screen.getByTestId('pane-empty')).toHaveTextContent('Nothing open');
    // The idle pane is where the keyboard is worth teaching.
    expect(screen.getByTestId('pane-empty')).toHaveTextContent('e to archive');
  });

  it('shows the open message, its triage state, and Keep / Archive', () => {
    view.message = makeMessage({ subject: 'Hello there', kept: true });
    render(<ReadingPane id="m1" status="kept" {...props} />);
    expect(screen.getByTestId('message-subject')).toHaveTextContent('Hello there');
    // A toggle keeps its name; the pressed state carries "kept".
    expect(screen.getByTestId('detail-keep')).toHaveTextContent('Keep');
    expect(screen.getByTestId('detail-keep')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('pane-state')).toHaveTextContent(
      'Kept · the sweep leaves this alone',
    );
    fireEvent.click(screen.getByTestId('detail-archive'));
    expect(view.archive).toHaveBeenCalled();
  });

  it('an archived message offers Restore instead of Archive; a fresh one has no state line', () => {
    view.message = makeMessage({ archivedAt: '2026-11-29T00:00:00Z' });
    render(<ReadingPane id="m1" status="archived" {...props} />);
    expect(screen.queryByTestId('detail-archive')).toBeNull();
    fireEvent.click(screen.getByTestId('detail-restore'));
    expect(props.onRestore).toHaveBeenCalledWith('m1');
  });

  it('a filed message says so and offers Move but not Archive', () => {
    view.message = makeMessage({ folder: 'Receipts' });
    render(<ReadingPane id="m3" status="filed" {...props} />);
    expect(screen.getByTestId('pane-state')).toHaveTextContent('Filed in a folder');
    expect(screen.queryByTestId('detail-archive')).toBeNull();
    expect(screen.getByTestId('detail-move')).toBeInTheDocument();
  });

  it('a fresh message has no state line', () => {
    view.message = makeMessage();
    render(<ReadingPane id="m2" status="fresh" {...props} />);
    expect(screen.queryByTestId('pane-state')).toBeNull();
  });
});
