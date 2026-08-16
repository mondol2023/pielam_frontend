import { useMutation } from '@tanstack/react-query';

import { endpoints, securityClient as defaultClient, type AccountActionInput, type SecurityClient } from '../../api';
import { routes } from '../../app/routes';
import { useToast } from '../../components/ui';
import { securityErrorMessage } from './errorMessage';

export type DataExportFormat = 'json' | 'csv';

export interface UseAccountActionsOptions {
  readonly client?: SecurityClient | undefined;
}

export interface AccountActionsState {
  readonly exportUrl: (format: DataExportFormat) => string;
  readonly regenerateJwtKeys: (password: string) => void;
  readonly isRegeneratingJwt: boolean;
  readonly deactivateAccount: (input: AccountActionInput) => void;
  readonly isDeactivating: boolean;
  readonly deleteAccount: (input: AccountActionInput) => void;
  readonly isDeleting: boolean;
}

/**
 * `ExportUserDataView` answers with `Content-Disposition: attachment` — a file
 * download meant for a real browser navigation, not a `fetch` call a Zod
 * schema can decode. So `exportUrl` is a plain link-builder for an
 * `<a href>`, the same "browser-owned navigation" pattern the codebase already
 * uses for `serverRoutes`.
 *
 * Deactivate/delete both call `logout(request)` server-side, so on success this
 * hook does a *hard* navigation (`window.location.assign`) to
 * `redirect_url` rather than `useNavigate` — the client-side query cache and
 * any in-memory auth state are now stale, and a full reload is the only way to
 * guarantee nothing still reads them as if the session were live.
 */
export function useAccountActions(options: UseAccountActionsOptions = {}): AccountActionsState {
  const { client = defaultClient } = options;
  const toast = useToast();

  const goToRedirect = (redirectUrl: string | null) => {
    window.location.assign(redirectUrl ?? routes.signIn);
  };

  const regenerateMutation = useMutation({
    mutationFn: (password: string) => client.regenerateJwtKeys(password),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message === '' ? 'API keys regenerated.' : result.message);
      } else {
        toast.error(result.message === '' ? 'Could not regenerate API keys.' : result.message);
      }
    },
    onError: (error) => {
      toast.error(securityErrorMessage(error, 'Could not regenerate API keys.'));
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (input: AccountActionInput) => client.deactivateAccount(input),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message === '' ? 'Your account has been deactivated.' : result.message);
        goToRedirect(result.redirect_url);
      } else {
        toast.error(result.message === '' ? 'Could not deactivate your account.' : result.message);
      }
    },
    onError: (error) => {
      toast.error(securityErrorMessage(error, 'Could not deactivate your account.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (input: AccountActionInput) => client.deleteAccount(input),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message === '' ? 'Your account has been deleted.' : result.message);
        goToRedirect(result.redirect_url);
      } else {
        toast.error(result.message === '' ? 'Could not delete your account.' : result.message);
      }
    },
    onError: (error) => {
      toast.error(securityErrorMessage(error, 'Could not delete your account.'));
    },
  });

  return {
    exportUrl: (format) => `${endpoints.dataExport}?format=${format}`,
    regenerateJwtKeys: (password) => {
      if (!regenerateMutation.isPending) regenerateMutation.mutate(password);
    },
    isRegeneratingJwt: regenerateMutation.isPending,
    deactivateAccount: (input) => {
      if (!deactivateMutation.isPending) deactivateMutation.mutate(input);
    },
    isDeactivating: deactivateMutation.isPending,
    deleteAccount: (input) => {
      if (!deleteMutation.isPending) deleteMutation.mutate(input);
    },
    isDeleting: deleteMutation.isPending,
  };
}
