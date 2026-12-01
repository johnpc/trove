import { act, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const toast = vi.hoisted(() => vi.fn());
vi.mock('./toastBus', () => ({ showToast: toast }));
import { reason, useHandoff, type Landing } from './useHandoff';

function Landing({ exchange }: { exchange: () => Promise<Landing> }) {
  useHandoff(exchange);
  return <p>landing</p>;
}
function Away() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate('/elsewhere')}>
      leave
    </button>
  );
}

describe('useHandoff', () => {
  it('exchanges once under StrictMode, then lands with its note', async () => {
    const exchange = vi.fn(async () => ({ to: '/done', note: 'Connected' }));
    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/cb']}>
          <Routes>
            <Route path="/cb" element={<Landing exchange={exchange} />} />
            <Route path="/done" element={<p>done</p>} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    );
    expect(await screen.findByText('done')).toBeInTheDocument();
    expect(exchange).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith('Connected');
  });

  it('does not move a person who already left the page', async () => {
    let finish: (l: Landing) => void = () => {};
    const exchange = () => new Promise<Landing>((r) => (finish = r));
    render(
      <MemoryRouter initialEntries={['/cb']}>
        <Routes>
          <Route
            path="/cb"
            element={
              <>
                <Landing exchange={exchange} />
                <Away />
              </>
            }
          />
          <Route path="/elsewhere" element={<p>elsewhere</p>} />
          <Route path="/done" element={<p>done</p>} />
        </Routes>
      </MemoryRouter>,
    );
    act(() => screen.getByText('leave').click());
    expect(screen.getByText('elsewhere')).toBeInTheDocument();
    await act(async () => finish({ to: '/done' }));
    expect(screen.queryByText('done')).toBeNull();
    expect(screen.getByText('elsewhere')).toBeInTheDocument();
  });

  it('words a failure in its own words, or the fallback', () => {
    expect(reason(new Error('denied'), 'Failed.')).toBe('denied');
    expect(reason(new Error(''), 'Failed.')).toBe('Failed.');
    expect(reason(null, 'Failed.')).toBe('Failed.');
  });
});
