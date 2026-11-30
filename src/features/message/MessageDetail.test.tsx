import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

function Probe() {
  return <div data-testid="probe">{useLocation().search}</div>;
}
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import type { InboxMessage } from '../inbox/triage';

const detail = vi.hoisted(() => ({
  message: null as InboxMessage | null,
  status: 'ready' as 'loading' | 'error' | 'empty' | 'ready',
  refetch: vi.fn(),
  keep: vi.fn(),
  archive: vi.fn(),
  toggleRead: vi.fn(),
  folders: [{ id: 'f1', mailboxId: 'mb1', externalId: 'Receipts', name: 'Receipts' }],
  moveTo: vi.fn(),
  selves: ['me@trove.demo'],
  canReplyAll: false,
}));
vi.mock('./useMessageDetail', () => ({ useMessageDetail: () => detail }));
const wide = vi.hoisted(() => ({ value: false }));
vi.mock('../shell/useWideLayout', () => ({
  useWideLayout: () => wide.value,
  useRailLayout: () => false,
}));

import { MessageDetail } from './MessageDetail';

const renderDetail = () =>
  render(
    <MemoryRouter>
      <MessageDetail />
    </MemoryRouter>,
  );

describe('MessageDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    detail.status = 'ready';
  });

  it('shows the message and wires Keep / Archive', () => {
    detail.message = makeMessage({ subject: 'Hello', body: 'Body text', kept: false });
    renderDetail();
    expect(screen.getByTestId('message-subject')).toHaveTextContent('Hello');
    expect(screen.getByTestId('message-body')).toHaveTextContent('Body text');
    fireEvent.click(screen.getByTestId('detail-keep'));
    expect(detail.keep).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('detail-archive'));
    expect(detail.archive).toHaveBeenCalled();
    expect(screen.getByTestId('detail-keep')).toHaveTextContent('Keep');
  });

  it('offers Reply and Forward into the compose screen', () => {
    detail.message = makeMessage({ id: 'm7' });
    renderDetail();
    const link = (id: string) =>
      (screen.getByTestId(id) as HTMLElement & { routerLink?: string }).routerLink;
    expect(link('detail-reply')).toBe('/compose?mode=reply&quote=m7');
    // Reply all appears only when others were on the thread.
    expect(screen.queryByTestId('detail-reply-all')).toBeNull();
    expect(link('detail-forward')).toBe('/compose?mode=forward&quote=m7');
  });

  it('shows who else got the message ("me" for our own address), and offers Reply all when told', () => {
    detail.message = makeMessage({
      id: 'm8',
      to: 'Me <me@trove.demo>',
      cc: 'Ann <ann@c.org>, bob@d.com',
    });
    detail.canReplyAll = true;
    renderDetail();
    detail.canReplyAll = false;
    expect(screen.getByTestId('message-recipients')).toHaveTextContent('To me · Cc Ann, bob@d.com');
    const link = (id: string) =>
      (screen.getByTestId(id) as HTMLElement & { routerLink?: string }).routerLink;
    expect(link('detail-reply-all')).toBe('/compose?mode=replyAll&quote=m8');
  });

  it('labels a kept message as Kept', () => {
    detail.message = makeMessage({ kept: true });
    renderDetail();
    expect(screen.getByTestId('detail-keep')).toHaveTextContent('Kept');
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
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('?m=m9');
    wide.value = false;
  });
});
