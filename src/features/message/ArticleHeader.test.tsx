import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { ArticleHeader } from './ArticleHeader';

describe('ArticleHeader', () => {
  it('names who it went to, and Details opens every address in full', () => {
    const m = makeMessage({
      to: 'Me <me@trove.demo>',
      cc: 'Ann <ann@x.io>',
    });
    render(<ArticleHeader m={m} selves={['me@trove.demo']} />);
    expect(screen.getByTestId('message-recipients')).toHaveTextContent('To me · Cc Ann');
    expect(screen.queryByTestId('message-details')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.getAllByTestId('details-address').map((e) => e.textContent)).toContain(
      'ann@x.io',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Hide details' }));
    expect(screen.queryByTestId('message-details')).toBeNull();
  });

  it('a message with only a To line, or none, still offers the details', () => {
    const { unmount } = render(
      <ArticleHeader m={makeMessage({ to: 'bob@y.io', cc: null })} selves={[]} />,
    );
    expect(screen.getByTestId('message-recipients')).toHaveTextContent('To bob@y.io');
    unmount();
    render(<ArticleHeader m={makeMessage({ to: null, cc: 'c@d.io' })} selves={[]} />);
    expect(screen.getByTestId('message-recipients')).toHaveTextContent('Cc c@d.io');
    expect(screen.getByRole('button', { name: 'Details' })).toBeInTheDocument();
  });
});
