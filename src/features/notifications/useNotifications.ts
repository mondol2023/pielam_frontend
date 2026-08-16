import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  notificationsClient as defaultClient,
  queryKeys,
  type LatestNotifications,
  type NotificationsClient,
} from '../../api';
import { useToast } from '../../components/ui';

/**
 * `GET /notifications/latest/` — `backend/templates/notify/notifications.html`.
 *
 * The template's page is paginated and filterable by type/read-state through
 * `NotificationView` (`?type=`, `?unread=1`, `?page=`), but none of that reaches
 * the JSON side: `latest()` in `apps/notify/views/pulse.py` always returns the
 * caller's ten most recent notifications, full stop. So this hook — and the page
 * built on it — shows that fixed, capped list rather than a paginated feed. An
 * "Unread" toggle is still offered below, but it filters those ten client-side;
 * it is not a request for a different set from the server.
 *
 * Same accepted-scope-limit shape as `useDashboard`.
 */
export interface UseNotificationsOptions {
  readonly client?: NotificationsClient | undefined;
}

export interface NotificationsState {
  readonly notifications: LatestNotifications | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly refetch: () => void;
  readonly markRead: (uuid: string) => void;
  readonly isMarkingRead: (uuid: string) => boolean;
  readonly markAllRead: () => void;
  readonly isMarkingAll: boolean;
}

export function useNotifications(options: UseNotificationsOptions = {}): NotificationsState {
  const { client = defaultClient } = options;
  const queryClient = useQueryClient();
  const toast = useToast();

  const query = useQuery({
    queryKey: queryKeys.notifications.latest,
    queryFn: ({ signal }) => client.fetchLatest({ signal }),
    staleTime: 15_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  /** Snapshot-then-patch, same shape as `useFollow`'s `patch` — this is the rollback. */
  const snapshot = () => queryClient.getQueryData<LatestNotifications>(queryKeys.notifications.latest);

  const markReadMutation = useMutation({
    mutationFn: (uuid: string) => client.markRead(uuid),

    onMutate: (uuid: string) => {
      const previous = snapshot();
      queryClient.setQueryData<LatestNotifications>(queryKeys.notifications.latest, (data) => {
        if (data === undefined) return data;
        const target = data.results.find((item) => item.uuid === uuid);
        if (target === undefined || target.is_read) return data;
        return {
          ...data,
          unread_count: Math.max(0, data.unread_count - 1),
          results: data.results.map((item) =>
            item.uuid === uuid ? { ...item, is_read: true } : item,
          ),
        };
      });
      return { previous };
    },

    onError: (error, _uuid, context) => {
      if (context !== undefined) queryClient.setQueryData(queryKeys.notifications.latest, context.previous);
      toast.error(error instanceof Error ? error.message : 'Could not mark that as read.');
    },

    onSuccess: (result) => {
      // The server's recomputed count wins — see `markReadSchema`'s header comment.
      queryClient.setQueryData<LatestNotifications>(queryKeys.notifications.latest, (data) =>
        data === undefined ? data : { ...data, unread_count: result.unread_count },
      );
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => client.markAllRead(),

    onMutate: () => {
      const previous = snapshot();
      queryClient.setQueryData<LatestNotifications>(queryKeys.notifications.latest, (data) =>
        data === undefined
          ? data
          : {
              ...data,
              unread_count: 0,
              results: data.results.map((item) => (item.is_read ? item : { ...item, is_read: true })),
            },
      );
      return { previous };
    },

    onError: (error, _void, context) => {
      if (context !== undefined) queryClient.setQueryData(queryKeys.notifications.latest, context.previous);
      toast.error(error instanceof Error ? error.message : 'Could not mark everything as read.');
    },

    onSuccess: (result) => {
      queryClient.setQueryData<LatestNotifications>(queryKeys.notifications.latest, (data) =>
        data === undefined ? data : { ...data, unread_count: result.unread_count },
      );
    },
  });

  return {
    notifications: query.data,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: () => {
      void query.refetch();
    },
    markRead: (uuid: string) => {
      if (!markReadMutation.isPending) markReadMutation.mutate(uuid);
    },
    isMarkingRead: (uuid: string) =>
      markReadMutation.isPending && markReadMutation.variables === uuid,
    markAllRead: () => {
      if (!markAllReadMutation.isPending) markAllReadMutation.mutate();
    },
    isMarkingAll: markAllReadMutation.isPending,
  };
}
