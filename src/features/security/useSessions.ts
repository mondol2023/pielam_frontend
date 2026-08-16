import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys, securityClient as defaultClient, type SecurityClient, type SessionsList } from '../../api';
import { useToast } from '../../components/ui';
import { securityErrorMessage } from './errorMessage';

/** `GET /engine/security/sessions/` + `POST .../terminate/` — `SessionsSection.tsx`. */

export interface UseSessionsOptions {
  readonly client?: SecurityClient | undefined;
}

export interface SessionsState {
  readonly sessions: SessionsList | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly refetch: () => void;
  readonly terminate: (sessionKey: string) => void;
  readonly isTerminating: (sessionKey: string) => boolean;
}

export function useSessions(options: UseSessionsOptions = {}): SessionsState {
  const { client = defaultClient } = options;
  const queryClient = useQueryClient();
  const toast = useToast();

  const query = useQuery({
    queryKey: queryKeys.security.sessions,
    queryFn: ({ signal }) => client.fetchSessions({ signal }),
    staleTime: 15_000,
  });

  const terminateMutation = useMutation({
    mutationFn: (sessionKey: string) => client.terminateSession(sessionKey),

    onSuccess: (result, sessionKey) => {
      if (result.success) {
        toast.success(result.message === '' ? 'Session ended.' : result.message);
        queryClient.setQueryData<SessionsList>(queryKeys.security.sessions, (data) =>
          data === undefined
            ? data
            : {
                ...data,
                sessions: data.sessions.filter((session) => session.session_key !== sessionKey),
                total: Math.max(0, data.total - 1),
              },
        );
      } else {
        toast.error(result.message === '' ? 'Could not end that session.' : result.message);
      }
    },

    onError: (error) => {
      // See `terminateSessionResultSchema`'s header comment in `schemas/security.ts`:
      // this route is missing its `<session_key>` segment server-side, so this
      // reliably fails with a generic server error until the backend is fixed.
      toast.error(securityErrorMessage(error, 'Could not end that session.'));
    },
  });

  return {
    sessions: query.data,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: () => {
      void query.refetch();
    },
    terminate: (sessionKey) => {
      if (!terminateMutation.isPending) terminateMutation.mutate(sessionKey);
    },
    isTerminating: (sessionKey) =>
      terminateMutation.isPending && terminateMutation.variables === sessionKey,
  };
}
