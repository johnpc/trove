import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import type { Draft } from './composeDraft';
import { ComposeForm } from './ComposeForm';

const draft = (over: Partial<Draft> = {}): Draft => ({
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
  ...over,
});
const mount = (d: Draft) =>
  render(
    <ComposeForm draft={d} mailboxes={[]} set={vi.fn()} problem={null} error={null} draftId="d1" />,
  );

describe('ComposeForm', () => {
  it('focuses To while it is empty (new message, forward), else the top of the body', () => {
    const first = mount(draft());
    expect(document.activeElement).toBe(screen.getByLabelText('To'));
    first.unmount();
    mount(draft({ kind: 'reply', to: 'mom@family.demo', body: '\n\nOn … wrote:\n> hi' }));
    expect(document.activeElement).toBe(screen.getByTestId('compose-body'));
    expect((document.activeElement as HTMLTextAreaElement).selectionStart).toBe(0);
  });

  it('Cc is folded until seeded or asked for', () => {
    const first = mount(draft());
    expect(screen.queryByLabelText('Cc')).toBeNull();
    first.unmount();
    mount(draft({ kind: 'replyAll', to: 'a@b.co', cc: 'Cy <cy@d.com>' }));
    // A complete entry is a chip; the line itself rides on the row.
    expect(screen.getByTestId('compose-field-Cc')).toHaveAttribute('data-value', 'Cy <cy@d.com>');
    expect(screen.getByTestId('compose-field-Cc')).toHaveTextContent('Cy');
    // Bcc opens with it, empty, Mail's way.
    expect(screen.getByTestId('compose-field-Bcc')).toHaveAttribute('data-value', '');
  });

  it('the Cc/Bcc pill opens both lines, and a seeded Bcc opens them too', () => {
    const first = mount(draft());
    expect(screen.queryByLabelText('Bcc')).toBeNull();
    fireEvent.click(screen.getByTestId('compose-show-cc'));
    expect(screen.getByLabelText('Cc')).toBeInTheDocument();
    expect(screen.getByLabelText('Bcc')).toBeInTheDocument();
    expect(screen.queryByTestId('compose-show-cc')).toBeNull();
    first.unmount();
    mount(draft({ bcc: 'quiet@e.com' }));
    expect(screen.getByTestId('compose-field-Bcc')).toHaveTextContent('quiet@e.com');
  });
});
