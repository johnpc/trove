import { QueryClient, MutationCache } from '@tanstack/react-query';
import { showToast } from '../features/shell/toastBus';

/** App-wide react-query client. Server state (Amplify data) lives here. The
 * global mutation onError surfaces a toast so a failed write (archive, keep…)
 * tells the user instead of silently rolling back. */
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } },
  mutationCache: new MutationCache({
    onError: () => showToast('Something went wrong. Check your connection and try again.'),
  }),
});
