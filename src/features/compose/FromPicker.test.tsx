import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FromPicker } from './FromPicker';

const personal = { id: 'a', displayName: 'Personal', address: 'john@trove.demo' };
const work = { id: 'b', displayName: 'Work', address: 'john@acme-widgets.demo' };

describe('FromPicker', () => {
  it('names the one mailbox by its address, with its name on hover', () => {
    render(<FromPicker mailboxes={[personal]} value="a" onChange={vi.fn()} trailing={<b />} />);
    const one = screen.getByTestId('compose-from-one');
    // The address decides which account the mail leaves from; it is what fits.
    expect(one).toHaveTextContent(/^john@trove\.demo$/);
    expect(one).toHaveAttribute('title', 'Personal · john@trove.demo');
  });

  it('offers every mailbox by name and address when there is a choice', () => {
    render(<FromPicker mailboxes={[personal, work]} value="b" onChange={vi.fn()} />);
    expect(screen.getAllByText(/ · /).map((o) => o.textContent)).toEqual([
      'Personal · john@trove.demo',
      'Work · john@acme-widgets.demo',
    ]);
  });

  it('is absent with one mailbox and nothing to put beside it', () => {
    const { container } = render(
      <FromPicker mailboxes={[personal]} value="a" onChange={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
