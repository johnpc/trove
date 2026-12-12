import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useRef } from 'react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { Toast } from './Toast';
import { showToast } from './toastBus';

/** Toast + a button that navigates, inside a router. */
function Harness() {
  const navigate = useNavigate();
  const n = useRef(0);
  return (
    <>
      <Toast />
      <button onClick={() => navigate(`/screen-${++n.current}`)}>go</button>
    </>
  );
}
const mount = () =>
  render(
    <MemoryRouter initialEntries={['/inbox']}>
      <Routes>
        <Route path="*" element={<Harness />} />
      </Routes>
    </MemoryRouter>,
  );

describe('Toast', () => {
  afterEach(() => vi.useRealTimers());

  it('renders nothing until a message arrives, then auto-dismisses', () => {
    vi.useFakeTimers();
    mount();
    expect(screen.queryByTestId('app-toast')).toBeNull();
    act(() => showToast('Saved', undefined, 1000));
    expect(screen.getByRole('alert')).toHaveTextContent('Saved');
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByTestId('app-toast')).toBeNull();
  });

  it('a toast shown by the action survives the action click', () => {
    mount();
    const run = vi.fn(() => showToast('Restored 2 messages as unread', undefined, 4000));
    act(() => showToast('Archived 2 messages', { label: 'Undo', run }));
    act(() => screen.getByTestId('app-toast-action').click());
    expect(screen.getByTestId('app-toast')).toHaveTextContent('Restored 2 messages as unread');
  });

  it('runs the action and dismisses; the close button dismisses too', () => {
    mount();
    const run = vi.fn();
    act(() => showToast('Archived 3 messages', { label: 'Undo', run }));
    fireEvent.click(screen.getByTestId('app-toast-action'));
    expect(run).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('app-toast')).toBeNull();

    act(() => showToast('Note'));
    fireEvent.click(screen.getByLabelText('Dismiss'));
    expect(screen.queryByTestId('app-toast')).toBeNull();
  });

  it('Undo takes focus yet the clock keeps running, so the toast leaves on its own', () => {
    vi.useFakeTimers();
    mount();
    act(() => showToast('Archived 1 message', { label: 'Undo', run: vi.fn() }, 1000));
    expect(document.activeElement).toBe(screen.getByTestId('app-toast-action'));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByTestId('app-toast')).toBeNull();
  });

  it('a person reaching the toast (Tab, or a mouse over it) pauses it; leaving restarts it; Escape dismisses', () => {
    vi.useFakeTimers();
    mount();
    act(() => showToast('Archived 1 message', { label: 'Undo', run: vi.fn() }, 1000));
    const toast = screen.getByTestId('app-toast');
    act(() => fireEvent.blur(toast, { relatedTarget: document.body }));
    act(() => fireEvent.focus(toast));
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByTestId('app-toast')).toBeInTheDocument();
    act(() => fireEvent.blur(toast, { relatedTarget: document.body }));
    act(() => vi.advanceTimersByTime(999));
    expect(screen.getByTestId('app-toast')).toBeInTheDocument();
    act(() => fireEvent.pointerEnter(toast, { pointerType: 'mouse' }));
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByTestId('app-toast')).toBeInTheDocument();
    act(() => fireEvent.pointerLeave(toast, { pointerType: 'mouse' }));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByTestId('app-toast')).toBeNull();
    act(() => showToast('Note', undefined, 1000));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('app-toast')).toBeNull();
  });

  it('a route change drops a stale toast but keeps one shown moments before', () => {
    vi.useFakeTimers();
    mount();
    act(() => showToast('Archived 1 message', undefined, 10000));
    fireEvent.click(screen.getByText('go'));
    expect(screen.getByTestId('app-toast')).toHaveTextContent('Archived 1 message');
    act(() => vi.advanceTimersByTime(2000));
    act(() => showToast('Old news', undefined, 10000));
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(screen.getByText('go'));
    expect(screen.queryByTestId('app-toast')).toBeNull();
  });
});
