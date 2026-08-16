import { useQuery } from '@tanstack/react-query';

import {
  dashboardClient as defaultClient,
  queryKeys,
  type Dashboard,
  type DashboardClient,
} from '../../api';

/**
 * `GET /customer/api/dashboard/` — `backend/templates/customer/dashboard.html`.
 *
 * The backend shell (trending products, featured brands/categories) is
 * CDN-cached for 30s and identical for every visitor; the `user` fragment is
 * private and cached for 15s server-side. `staleTime` here is set to match
 * the shorter of the two so the client never holds data past what the server
 * itself considers fresh, whether or not a session is present.
 */
export interface UseDashboardOptions {
  readonly client?: DashboardClient | undefined;
  readonly enabled?: boolean | undefined;
}

export interface DashboardState {
  readonly dashboard: Dashboard | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly refetch: () => void;
}

export function useDashboard(options: UseDashboardOptions = {}): DashboardState {
  const { client = defaultClient, enabled = true } = options;

  const query = useQuery({
    queryKey: queryKeys.dashboard.all,
    queryFn: ({ signal }) => client.fetch({ signal }),
    enabled,
    staleTime: 15_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  return {
    dashboard: query.data,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: () => {
      void query.refetch();
    },
  };
}
