import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

function Probe() {
  return <div data-testid="probe">{useLocation().search}</div>;
}
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { queryWrapper } from '../../test/queryWrapper';
import type { InboxMessage } from '../inbox/triage';

const detail = vi.hoisted(() => ({
  message: null as InboxMessage | null,
  status: 'ready' as 'loading' | 'error' | 'empty' | 'ready',
  refetch: vi.fn(),
  keep: vi.fn(),
  archive: vi.fn(),
  restore: vi.fn(),
  toggleRead: vi.fn(),
  folders: [{ id: 'f1', mailboxId: 'mb1', externalId: 'Receipts', name: 'Receipts' }],
  moveTo: vi.fn(),
  selves: ['me@trove.demo'],
  canReplyAll: false,
}));
vi.mock('./useMessageDetail', () => ({ useMessageDetail: () => detail }));
const adjacent = vi.hoisted(() => ({ prev: null as string | null, next: 'm2' as string | null }));
vi.mock('./useAdjacent', () => ({ useAdjacent: () => adjacent }));
// The conversation strip reads three list caches; the page under test has none.
vi.mock('./useConversation', () => ({ useConversation: () => [] }));
const wide = vi.hoisted(() => ({ value: false }));
vi.mock('../shell/useWideLayout', () => ({
  useWideLayout: () => wide.value,
  useRailLayout: () => false,
}));

import { MessageDetail } from './MessageDetail';

type Sheet = HTMLElement & { isOpen: boolean; buttons: { text: string; handler?: () => void }[] };
const renderDetail = () =>
  render(
    <MemoryRouter>
      <MessageDetail />
    </MemoryRouter>,
    { wrapper: queryWrapper() },
  );

describe('MessageDetail (the phone page, shaped like Apple Mail)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    detail.status = 'ready';
  });

  it('shows sender, subject and body, and Archive is on the bar', () => {
    detail.message = makeMessage({ subject: 'Hello', body: 'Body text', fromName: 'Priya' });
    renderDetail();
    expect(screen.getByTestId('message-subject')).toHaveTextContent('Hello');
    expect(screen.getByTestId('message-header')).toHaveTextContent('Priya');
    expect(screen.getByTestId('message-body')).toHaveTextContent('Body text');
    fireEvent.click(screen.getByTestId('detail-archive'));
    expect(detail.archive).toHaveBeenCalled();
    // Up / down through the list: nothing before this one, something after.
    expect(screen.getByTestId('message-prev')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('message-next')).toHaveAttribute('aria-disabled', 'false');
  });

  it('the address waits behind "To:" like Mail; a tap shows From / To / Cc', () => {
    detail.message = makeMessage({ to: 'Me <me@trove.demo>', cc: 'Ann <ann@c.org>' });
    renderDetail();
    expect(screen.getByTestId('message-header')).toHaveTextContent('To: me');
    expect(screen.queryByTestId('message-details')).toBeNull();
    fireEvent.click(screen.getByTestId('message-details-toggle'));
    expect(screen.getByTestId('message-details')).toHaveTextContent('Ann');
  });

  it("Reply opens Mail's sheet: Reply, Forward, Mark as Unread, and Keep where Mail has Flag", () => {
    detail.message = makeMessage({ id: 'm7', read: true, kept: false });
    renderDetail();
    fireEvent.click(screen.getByTestId('detail-reply'));
    const sheet = screen.getByTestId('reply-sheet') as Sheet;
    expect(sheet.isOpen).toBe(true);
    expect(sheet.buttons.map((b) => b.text)).toEqual([
      'Reply',
      'Forward',
      'Mark as Unread',
      'Keep',
      'Cancel',
    ]);
    sheet.buttons[2].handler?.();
    expect(detail.toggleRead).toHaveBeenCalled();
    sheet.buttons[3].handler?.();
    expect(detail.keep).toHaveBeenCalled();
  });

  it('offers Reply All only when others were on the thread; Move lists the folders', () => {
    detail.message = makeMessage({ id: 'm8', kept: true });
    detail.canReplyAll = true;
    renderDetail();
    detail.canReplyAll = false;
    fireEvent.click(screen.getByTestId('detail-reply'));
    const reply = screen.getByTestId('reply-sheet') as Sheet;
    expect(reply.buttons.map((b) => b.text)).toContain('Reply All');
    expect(reply.buttons.map((b) => b.text)).toContain('Unkeep');
    fireEvent.click(screen.getByTestId('detail-move'));
    const move = screen.getByTestId('move-sheet') as Sheet;
    expect(move.buttons.map((b) => b.text)).toEqual(['Receipts', 'Cancel']);
    move.buttons[0].handler?.();
    expect(detail.moveTo).toHaveBeenCalledWith(detail.folders[0]);
  });

  it('an archived message offers Restore and no Move', () => {
    detail.message = makeMessage({ archivedAt: 't' });
    renderDetail();
    fireEvent.click(screen.getByTestId('detail-restore'));
    expect(detail.restore).toHaveBeenCalled();
    expect(screen.queryByTestId('detail-move')).toBeNull();
  });

  it('handles loading, error, and gone states', () => {
    detail.message = null;
    detail.status = 'loading';
    const { unmount } = renderDetail();
    expect(screen.getByTestId('load-loading')).toBeInTheDocument();
    unmount();
    detail.status = 'error';
    const r2 = renderDetail();
    fireEvent.click(screen.getByTestId('load-retry'));
    expect(detail.refetch).toHaveBeenCalled();
    r2.unmount();
    detail.status = 'empty';
    renderDetail();
    expect(screen.getByTestId('load-empty')).toHaveTextContent('This email is gone');
  });

  it('on a wide screen a deep link lands in the inbox pane', () => {
    wide.value = true;
    render(
      <MemoryRouter initialEntries={['/mail/m9']}>
        <Routes>
          <Route path="/mail/:id" element={<MessageDetail />} />
          <Route path="/inbox" element={<Probe />} />
        </Routes>
      </MemoryRouter>,
      { wrapper: queryWrapper() },
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('?m=m9');
    wide.value = false;
  });
});
