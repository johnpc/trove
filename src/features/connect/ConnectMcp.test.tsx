import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mutations = vi.hoisted(() => ({ approveMcp: vi.fn() }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { mutations },
}));
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ email: 'me@x.io' }) }));

import { ConnectMcp } from './ConnectMcp';

const C = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const url = (redirect = 'https://claude.ai/api/mcp/auth_callback') =>
  `/connect/mcp?client_id=abc&redirect_uri=${encodeURIComponent(redirect)}&state=s1&code_challenge=${C}&code_challenge_method=S256`;
const assign = vi.fn();

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ConnectMcp />
    </MemoryRouter>,
  );

describe('ConnectMcp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.setItem('CognitoIdentityServiceProvider.cid.me.refreshToken', 'rt-1');
    Object.defineProperty(window, 'location', {
      value: { ...window.location, assign },
      writable: true,
    });
  });
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('names the client and the account, approves, and sends the browser back with the code', async () => {
    mutations.approveMcp.mockResolvedValue({ data: 'code-1' });
    renderAt(url());
    expect(screen.getByTestId('connect-mcp')).toHaveTextContent('Let Claude use your Trove mail?');
    expect(screen.getByTestId('connect-account')).toHaveTextContent('me@x.io');
    fireEvent.click(screen.getByTestId('connect-approve'));
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith(
        'https://claude.ai/api/mcp/auth_callback?code=code-1&state=s1',
      ),
    );
    expect(screen.getByTestId('connect-mcp')).toHaveAttribute('data-status', 'approved');
  });

  it('a refused approval is said, and can be tried again', async () => {
    mutations.approveMcp.mockResolvedValue({
      data: null,
      errors: [{ message: 'That redirect address is not allowed.' }],
    });
    renderAt(url());
    fireEvent.click(screen.getByTestId('connect-approve'));
    await waitFor(() => expect(screen.getByTestId('connect-mcp')).toHaveTextContent('not allowed'));
    expect(screen.getByTestId('connect-approve')).toHaveTextContent('Try again');
    fireEvent.click(screen.getByTestId('connect-approve'));
    expect(screen.getByTestId('connect-approve')).toHaveTextContent('Approve');
  });

  it('a bad request is explained, and Not now shares nothing', () => {
    renderAt(url('https://evil.example/cb'));
    expect(screen.getByTestId('connect-mcp')).toHaveTextContent(
      'Trove does not send codes to https://evil.example/cb.',
    );
    cleanup();
    renderAt(url());
    fireEvent.click(screen.getByTestId('connect-refuse'));
    expect(screen.getByTestId('connect-mcp')).toHaveTextContent('Nothing was shared');
  });

  it('with no session token to share, says so instead of calling the server', async () => {
    window.localStorage.clear();
    renderAt(url());
    fireEvent.click(screen.getByTestId('connect-approve'));
    await waitFor(() =>
      expect(screen.getByTestId('connect-mcp')).toHaveTextContent('No session to share'),
    );
    expect(mutations.approveMcp).not.toHaveBeenCalled();
  });
});
