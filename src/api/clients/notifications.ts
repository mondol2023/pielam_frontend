import { endpoints } from '../endpoints';
import { httpClient } from '../httpClient';
import {
  latestNotificationsSchema,
  markAllReadSchema,
  markReadSchema,
  unreadCountSchema,
  type LatestNotifications,
  type MarkAllReadResult,
  type MarkReadResult,
  type UnreadCount,
} from '../schemas/notifications';
import type { HttpClient } from '../../lib/http';

/**
 * Notifications.
 *
 * The unread count is the only endpoint in the app that is polled, which makes
 * it the only one where request volume is a design constraint rather than a
 * detail. Two things keep it cheap: the transport's dedupe stage coalesces the
 * overlapping calls that happen when the navbar badge and the dropdown mount
 * together, and the poll interval is configuration (`VITE_NOTIFICATION_POLL_MS`,
 * `0` to disable) rather than a constant buried in a hook.
 */

export interface RequestOptions {
  readonly signal?: AbortSignal | undefined;
}

export interface NotificationsClient {
  fetchUnreadCount(options?: RequestOptions): Promise<UnreadCount>;
  fetchLatest(options?: RequestOptions): Promise<LatestNotifications>;
  markRead(uuid: string, options?: RequestOptions): Promise<MarkReadResult>;
  markAllRead(options?: RequestOptions): Promise<MarkAllReadResult>;
}

export function createNotificationsClient(http: HttpClient): NotificationsClient {
  return {
    async fetchUnreadCount(options = {}) {
      return http.get(endpoints.unreadCount, {
        schema: unreadCountSchema,
        signal: options.signal,
        /*
         * A missed poll is not a failure — the next one is seconds away. Retry
         * would only pile requests onto a server that is already struggling,
         * and the badge showing a stale number for one interval costs nothing.
         */
        retry: false,
        timeoutMs: 8_000,
      });
    },

    async fetchLatest(options = {}) {
      return http.get(endpoints.latestNotifications, {
        schema: latestNotificationsSchema,
        signal: options.signal,
      });
    },

    async markRead(uuid, options = {}) {
      return http.post(endpoints.markNotificationRead(uuid), {
        schema: markReadSchema,
        signal: options.signal,
      });
    },

    async markAllRead(options = {}) {
      return http.post(endpoints.markAllNotificationsRead, {
        schema: markAllReadSchema,
        signal: options.signal,
      });
    },
  };
}

export const notificationsClient = createNotificationsClient(httpClient);
