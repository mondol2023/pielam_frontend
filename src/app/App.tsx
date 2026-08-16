import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';

import { ToastProvider } from '../components/ui';

import { router } from './router';

/**
 * The provider stack. Order matters bottom-to-top: `RouterProvider` renders
 * pages that call `useToast()`, so `ToastProvider` has to be above it; nothing
 * here calls a query hook outside the router, so `QueryClientProvider` only
 * has to be above `ToastProvider`, not below it.
 *
 * One `QueryClient` per app instance (created outside render, not per-render —
 * a new instance on every render would drop the whole cache on any parent
 * re-render, which `<App>` has none of, but the pattern is cheap insurance).
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      /*
       * `httpClient` already retries failed requests (`lib/http/retry.ts`) with
       * its own backoff policy. Layering React Query's retry on top would mean a
       * request that has already been retried three times gets retried three
       * more times by a second, uncoordinated policy — so it is switched off here
       * and left entirely to the HTTP layer.
       */
      retry: false,
      /*
       * A feed/dashboard app, not a document the user tabs away from and back to
       * expecting the exact same state — refetching on focus would yank content
       * out from under someone mid-scroll. Explicit refetches (pull-to-refresh,
       * a mutation's `invalidateQueries`) are the only refetch triggers.
       */
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>
  );
}
