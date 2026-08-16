import { endpoints } from '../endpoints';
import { httpClient } from '../httpClient';
import { dashboardSchema, type Dashboard } from '../schemas/dashboard';
import type { HttpClient } from '../../lib/http';

export interface RequestOptions {
  readonly signal?: AbortSignal | undefined;
}

export interface DashboardClient {
  fetch(options?: RequestOptions): Promise<Dashboard>;
}

export function createDashboardClient(http: HttpClient): DashboardClient {
  return {
    async fetch(options = {}) {
      return http.get(endpoints.dashboard, {
        schema: dashboardSchema,
        signal: options.signal,
      });
    },
  };
}

export const dashboardClient = createDashboardClient(httpClient);
