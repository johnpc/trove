import { render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const m = vi.hoisted(() => ({ consume: vi.fn(), connect: vi.fn(), add: vi.fn(), toast: vi.fn() }));
vi.mock('./gmailConnect', () => ({
  consumeGmailCallback: m.consume,
  gmailCallbackUrl: (o: string) => `${o}/auth/gmail/callback`,
}));
vi.mock('./connectApi', () => ({ connectGmail: m.connect, useAddMailbox: () => m.add }));
vi.mock('../shell/toastBus', () => ({ showToast: m.toast }));

import { GmailCallback } from './GmailCallback';

const mount = () =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={['/auth/gmail/callback?code=c&state=s']}>
        <Routes>
          <Route path="/auth/gmail/callback" element={<GmailCallback />} />
          <Route path="/settings" element={<p>settings</p>} />
        </Routes>
      </MemoryRouter>
    </StrictMode>,
  );

describe('GmailCallback', () => {
  beforeEach(() => {
    m.consume.mockReset();
    m.connect.mockReset();
    m.add.mockReset();
    m.toast.mockReset();
  });
  it('hands the code to the backend once, caches the mailbox, toasts and returns to settings', async () => {
    m.consume.mockReturnValue('c');
    m.connect.mockResolvedValue({ id: 'mb', address: 'me@gmail.com', displayName: 'me' });
    mount();
    expect(screen.getByTestId('gmail-callback')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('settings')).toBeInTheDocument());
    expect(m.connect).toHaveBeenCalledTimes(1);
    expect(m.add).toHaveBeenCalledWith(expect.objectContaining({ id: 'mb' }));
    expect(m.toast).toHaveBeenCalledWith('Connected me@gmail.com. Pulling your inbox…');
  });
  it('reports a cancelled consent or a backend failure and returns to settings', async () => {
    m.consume.mockReturnValue(null);
    mount();
    await waitFor(() => expect(screen.getByText('settings')).toBeInTheDocument());
    expect(m.toast).toHaveBeenCalledWith('Gmail connect was cancelled.');
    m.consume.mockReturnValue('c');
    m.connect.mockRejectedValue(new Error('Google did not grant offline access'));
    mount();
    await waitFor(() =>
      expect(m.toast).toHaveBeenCalledWith('Google did not grant offline access'),
    );
  });
});
