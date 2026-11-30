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
}));
vi.mock('./useCompose', () => ({ useCompose: () => compose }));
import { ComposePane } from './ComposePane';

describe('ComposePane', () => {
  it('carries the title, Cancel, Send and the form; Send waits for a recipient', () => {
    render(
      <MemoryRouter>
        <ComposePane />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('screen-title')).toHaveTextContent('New message');
    expect(screen.getByTestId('compose-send')).toHaveProperty('disabled', true);
    expect(screen.getByLabelText('To')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('compose-cancel'));
    expect(compose.leave).toHaveBeenCalled();
  });
});
