import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OtherMatches } from './OtherMatches';

const mount = (count: number) =>
  render(
    <MemoryRouter>
      <OtherMatches count={count} href="/archive?q=mom" />
    </MemoryRouter>,
  );

describe('OtherMatches', () => {
  it('says nothing when the words find nothing elsewhere', () => {
    mount(0);
    expect(screen.queryByTestId('other-matches')).toBeNull();
  });
  it('counts the matches and leads to the Archive with the same words', () => {
    mount(1);
    expect(screen.getByTestId('other-matches')).toHaveTextContent('1 match in the Archive');
    expect(screen.getByTestId('other-matches')).toHaveAttribute('router-link', '/archive?q=mom');
  });
  it('pluralises', () => {
    mount(4);
    expect(screen.getByTestId('other-matches')).toHaveTextContent('4 matches in the Archive');
  });
});
