import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

function Probe() {
  return <div data-testid="probe">{useLocation().search}</div>;
}
import { describe, it, expect, vi } from 'vitest';
import type { Draft } from './composeDraft';

const compose = vi.hoisted(() => ({
  draft: {
    kind: 'reply',
    mailboxId: 'a',
    to: 'mom@family.demo',
    cc: '',
    bcc: '',
    attachments: '',
    subject: 'Re: Photos',
    body: '',
    inReplyTo: null,
    threadId: null,
  } as Draft | null,
  set: vi.fn(),
  mailboxes: [
    { id: 'a', displayName: 'Personal', address: 'a@b.c' },
    { id: 'b', displayName: 'Work', address: 'w@b.c' },
  ],
  problem: null as string | null,
  error: null as string | null,
  busy: false,
  submit: vi.fn(),
  status: 'ready' as 'ready' | 'loading' | 'error' | 'empty',
  retry: vi.fn(),
  dirty: false,
  leave: vi.fn(),
  park: vi.fn(),
}));
vi.mock('./useCompose', () => ({ useCompose: () => compose }));
vi.mock('../shell/Sidebar', () => ({ Sidebar: () => null }));
const wide = vi.hoisted(() => ({ value: false }));
vi.mock('../shell/useWideLayout', () => ({
  useWideLayout: () => wide.value,
  useRailLayout: () => false,
}));
import { Compose } from './Compose';

const mount = () =>
  render(
    <MemoryRouter>
      <Compose />
    </MemoryRouter>,
  );

describe('Compose', () => {
  it('shows the draft, the From picker when there is a choice, and sends', () => {
    mount();
    expect(screen.getByTestId('screen-title')).toHaveTextContent('Reply');
    expect(screen.getByTestId('compose-field-To')).toHaveAttribute('data-value', 'mom@family.demo');
    expect(screen.getByTestId('compose-chip')).toHaveTextContent('mom@family.demo');
    // Cc is folded until asked for (or seeded).
    expect(screen.queryByLabelText('Cc')).toBeNull();
    fireEvent.click(screen.getByTestId('compose-show-cc'));
    expect(screen.getByLabelText('Cc')).toBeInTheDocument();
    expect(screen.getByLabelText('Subject')).toHaveValue('Re: Photos');
    expect(screen.getByTestId('compose-mailbox')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('compose-body'), { target: { value: 'Hi' } });
    expect(compose.set).toHaveBeenCalledWith('body', 'Hi');
    fireEvent.click(screen.getByTestId('compose-send'));
    expect(compose.submit).toHaveBeenCalled();
  });

  it('explains what blocks sending, and reports a failure', () => {
    compose.problem = 'Add at least one recipient.';
    mount();
    expect(screen.getByTestId('compose-problem')).toHaveTextContent('Add at least one recipient.');
    // Reachable by keyboard, pointing at the reason, and inert until it is fixed.
    const send = screen.getByTestId('compose-send');
    expect(send).toHaveAttribute('aria-disabled', 'true');
    expect(send).toHaveAttribute('aria-describedby', 'compose-problem');
    expect(send).not.toHaveProperty('disabled', true);
    fireEvent.click(send);
    expect(compose.submit).not.toHaveBeenCalled();
    compose.problem = null;
    compose.error = 'Could not send.';
    compose.busy = true;
    mount();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not send.');
    expect(screen.getAllByTestId('compose-send')[1]).toHaveTextContent('Sending…');
  });

  it('shows a loading state until the quoted message is known', () => {
    compose.draft = null;
    compose.error = null;
    compose.problem = 'Loading…';
    compose.status = 'loading';
    mount();
    expect(screen.getAllByTestId('load-loading').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('compose-body')).toBeNull();
  });

  it('offers a retry when the quoted message could not be read', () => {
    compose.status = 'error';
    mount();
    expect(screen.getByTestId('load-error')).toBeInTheDocument();
    expect(screen.queryByTestId('compose-body')).toBeNull();
    fireEvent.click(screen.getByTestId('load-retry'));
    expect(compose.retry).toHaveBeenCalled();
  });

  it('Cancel leaves at once when nothing was typed, and asks first when something was', () => {
    compose.status = 'ready';
    compose.dirty = false;
    compose.busy = false;
    const first = mount();
    fireEvent.click(screen.getByTestId('compose-cancel'));
    expect(compose.leave).toHaveBeenCalledTimes(1);
    first.unmount();
    compose.dirty = true;
    mount();
    fireEvent.click(screen.getByTestId('compose-cancel'));
    expect(compose.leave).toHaveBeenCalledTimes(1);
    const alert = screen.getByTestId('compose-discard') as HTMLElement & {
      isOpen: boolean;
      buttons: { text: string; handler?: () => void }[];
    };
    expect(alert.isOpen).toBe(true);
    alert.buttons.find((b) => b.text === 'Delete Draft')?.handler?.();
    expect(compose.leave).toHaveBeenCalledTimes(2);
    // Save Draft keeps it (already saved as typed) and only goes back.
    alert.buttons.find((b) => b.text === 'Save Draft')?.handler?.();
    expect(compose.park).toHaveBeenCalledTimes(1);
  });

  it('on a wide screen the page hands the draft to the inbox pane, params intact', () => {
    wide.value = true;
    compose.status = 'ready';
    render(
      <MemoryRouter initialEntries={['/compose?mode=reply&quote=m7']}>
        <Routes>
          <Route path="/compose" element={<Compose />} />
          <Route path="/inbox" element={<Probe />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('?mode=reply&quote=m7&compose=1');
    wide.value = false;
  });
});
