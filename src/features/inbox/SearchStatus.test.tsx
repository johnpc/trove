import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SearchStatus } from './SearchStatus';

describe('SearchStatus', () => {
  it('says the server is being asked, or that it did not answer, else nothing', () => {
    const { rerender } = render(<SearchStatus searching failed={false} />);
    expect(screen.getByTestId('search-status')).toHaveTextContent('Searching your mail');
    rerender(<SearchStatus searching={false} failed />);
    expect(screen.getByTestId('search-status')).toHaveTextContent('didn’t answer');
    rerender(<SearchStatus searching={false} failed={false} />);
    expect(screen.queryByTestId('search-status')).toBeNull();
  });
});
