import { render, screen } from '@testing-library/react';
import { IonReactMemoryRouter } from '@ionic/react-router';
import { describe, it, expect, vi } from 'vitest';
import { makeQueryClient, queryWrapper } from './test/queryWrapper';

const auth = vi.hoisted(() => ({ status: 'authenticated', email: 'a@b.com', signOut: vi.fn() }));
vi.mock('./features/auth/useAuth', () => ({ useAuth: () => auth }));
vi.mock('./lib/dataClient', () => ({
  dataClient: {
    models: {
      Message: { list: vi.fn().mockResolvedValue({ data: [], nextToken: null }), get: vi.fn() },
      KnownSender: { list: vi.fn().mockResolvedValue({ data: [], nextToken: null }) },
      Mailbox: { list: vi.fn().mockResolvedValue({ data: [] }) },
    },
  },
  unwrap: <T,>(r: { data: T }) => r.data,
}));
vi.mock('./features/theme/useTheme', () => ({
  useTheme: () => ({ preference: 'system', setPreference: vi.fn() }),
}));

import { AppRoutes } from './AppRoutes';

const at = (path: string) => {
  const Wrapper = queryWrapper(makeQueryClient());
  render(
    <Wrapper>
      <IonReactMemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </IonReactMemoryRouter>
    </Wrapper>,
  );
};

describe('AppRoutes', () => {
  it('routes the signed-in surfaces and the 404', async () => {
    at('/settings');
    expect(await screen.findByTestId('settings-email')).toBeInTheDocument();
  });

  it('shows the 404 for unknown paths', async () => {
    at('/nope/nothing');
    expect(await screen.findByTestId('not-found')).toBeInTheDocument();
  });
});
