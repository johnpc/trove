import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { MessagePageHeader } from './MessagePageHeader';

describe('MessagePageHeader', () => {
  it('leads with the name, says "To: me", and shows addresses only on a tap', () => {
    const m = makeMessage({
      fromName: 'Airbnb',
      fromAddress: 'automated_at_airbnb_com_x@privaterelay.appleid.com',
      to: 'Me <me@trove.demo>',
      cc: null,
    });
    render(<MessagePageHeader m={m} selves={['me@trove.demo']} />);
    const header = screen.getByTestId('message-header');
    expect(header).toHaveTextContent('Airbnb');
    expect(header).toHaveTextContent('To: me');
    expect(header).not.toHaveTextContent('privaterelay');
    fireEvent.click(screen.getByTestId('message-details-toggle'));
    expect(screen.getByTestId('message-details')).toHaveTextContent('privaterelay');
    fireEvent.click(screen.getByTestId('message-details-toggle'));
    expect(screen.queryByTestId('message-details')).toBeNull();
  });

  it('a message with no To line still says who it reached', () => {
    render(<MessagePageHeader m={makeMessage({ to: null })} />);
    expect(screen.getByTestId('message-header')).toHaveTextContent('To: me');
  });
});
