import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { InboxMessage } from '../inbox/triage';
import { ConversationStrip } from './ConversationStrip';

const others = vi.hoisted(() => ({ list: [] as InboxMessage[] }));
vi.mock('./useConversation', () => ({ useConversation: () => others.list }));
const wide = vi.hoisted(() => ({ value: false }));
vi.mock('../shell/useWideLayout', () => ({ useWideLayout: () => wide.value }));

const msg = (id: string, over: Partial<InboxMessage> = {}) =>
  ({
    id,
    mailboxId: 'mb',
    fromName: 'Sam',
    subject: 's',
    snippet: 'In. I booked the 9am slot',
    receivedAt: '2026-11-29T11:48:00Z',
    ...over,
  }) as InboxMessage;

function Where() {
  const l = useLocation();
  return <div data-testid="where">{l.pathname + l.search}</div>;
}
const mount = () =>
  render(
    <MemoryRouter initialEntries={['/mail/a']}>
      <Routes>
        <Route path="*" element={<ConversationStrip m={msg('a')} />} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );

describe('ConversationStrip', () => {
  it('mounts nothing for a message on its own', () => {
    others.list = [];
    mount();
    expect(screen.queryByTestId('message-conversation')).toBeNull();
  });

  it('counts the rest, and a tap opens one on its own page on a phone', () => {
    others.list = [msg('b'), msg('c', { fromName: 'John' })];
    mount();
    expect(screen.getByTestId('message-conversation')).toHaveTextContent(
      '2 more in this conversation',
    );
    fireEvent.click(screen.getAllByTestId('conversation-row')[1]);
    expect(screen.getByTestId('where')).toHaveTextContent('/mail/c');
  });

  it('on a wide screen a tap opens it in the pane of the list it lives in', () => {
    wide.value = true;
    others.list = [msg('b', { folder: 'Sent' })];
    mount();
    expect(screen.getByTestId('message-conversation')).toHaveTextContent(
      '1 more in this conversation',
    );
    fireEvent.click(screen.getByTestId('conversation-row'));
    expect(screen.getByTestId('where')).toHaveTextContent('/folder/mb/Sent?m=b');
    wide.value = false;
  });
});
