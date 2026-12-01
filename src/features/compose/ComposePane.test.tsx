import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import type { Draft } from './composeDraft';

const compose = vi.hoisted(() => ({
  draft: {
    kind: 'new',
    mailboxId: 'a',
    to: '',
    cc: '',
    bcc: '',
    attachments: '',
    subject: '',
    body: '',
    inReplyTo: null,
    threadId: null,
    references: null,
  } as Draft | null,
  set: vi.fn(),
  mailboxes: [{ id: 'a', displayName: 'Personal', address: 'a@b.c' }],
  problem: 'Add at least one recipient.' as string | null,
  error: null as string | null,
  busy: false,
  submit: vi.fn(),
  status: 'ready' as const,
  retry: vi.fn(),
  dirty: false,
  leave: vi.fn(),
  park: vi.fn(),
  lifecycle: { status: 'writing', error: null } as ComposeState,
}));
vi.mock('./useCompose', () => ({ useCompose: () => compose }));
import { ComposePane } from './ComposePane';
import type { ComposeState } from '../../state/compose';

describe('ComposePane', () => {
  it('carries the title, Cancel, Send and the form; Send waits for a recipient', () => {
    render(
      <MemoryRouter>
        <ComposePane />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('compose-title')).toHaveTextContent('New message');
    expect(screen.getByTestId('compose-send')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByLabelText('To')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('compose-cancel'));
    expect(compose.leave).toHaveBeenCalled();
  });

  it('Escape cancels like the button', () => {
    render(
      <MemoryRouter>
        <ComposePane />
      </MemoryRouter>,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(compose.leave).toHaveBeenCalled();
  });

  it('steps aside for a row tapped beside an untouched draft, and holds a written one', () => {
    const paneAt = (search: string) =>
      render(
        <MemoryRouter initialEntries={[`/inbox${search}`]}>
          <ComposePane />
        </MemoryRouter>,
      );
    compose.dirty = false;
    const first = paneAt('?compose=1&mode=new&m=m9');
    expect(compose.leave).toHaveBeenCalledTimes(1);
    first.unmount();
    compose.leave.mockClear();
    compose.dirty = true;
    const second = paneAt('?compose=1&mode=new&m=m9');
    expect(compose.leave).not.toHaveBeenCalled();
    second.unmount();
    compose.dirty = false;
  });

  it('never deletes a saved draft that is still loading; one that cannot open steps aside and keeps it', () => {
    const paneAt = (search: string) =>
      render(
        <MemoryRouter initialEntries={[`/inbox${search}`]}>
          <ComposePane />
        </MemoryRouter>,
      );
    compose.leave.mockClear();
    // Before its seed exists a draft reads as untouched; deleting it then lost
    // what was saved under it. It waits instead.
    compose.lifecycle = { status: 'loading' };
    const loading = paneAt('?compose=1&draft=d1&m=m9');
    expect(compose.leave).not.toHaveBeenCalled();
    expect(compose.park).not.toHaveBeenCalled();
    loading.unmount();
    compose.lifecycle = { status: 'unavailable' };
    paneAt('?compose=1&draft=d1&m=m9');
    expect(compose.park).toHaveBeenCalledTimes(1);
    expect(compose.leave).not.toHaveBeenCalled();
    compose.lifecycle = { status: 'writing', error: null };
  });
});
