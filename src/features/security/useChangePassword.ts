import { useMutation } from '@tanstack/react-query';

import { securityClient as defaultClient, type ChangePasswordInput, type SecurityClient } from '../../api';
import { useToast } from '../../components/ui';
import { securityErrorMessage } from './errorMessage';

/** `POST /engine/security/password/change/` — `ChangePasswordSection.tsx`. */

export interface UseChangePasswordOptions {
  readonly client?: SecurityClient | undefined;
}

export interface ChangePasswordState {
  readonly changePassword: (input: ChangePasswordInput) => void;
  readonly isSubmitting: boolean;
}

export function useChangePassword(options: UseChangePasswordOptions = {}): ChangePasswordState {
  const { client = defaultClient } = options;
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: (input: ChangePasswordInput) => client.changePassword(input),

    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message === '' ? 'Password changed.' : result.message);
      } else {
        // Defensive: the view answers logical failures with a non-2xx status in
        // practice (see `schemas/security.ts`'s header comment), so this branch
        // is a safety net, not the expected path.
        toast.error(result.message === '' ? 'Could not change your password.' : result.message);
      }
    },

    onError: (error) => {
      toast.error(securityErrorMessage(error, 'Could not change your password.'));
    },
  });

  return {
    changePassword: (input) => {
      if (!mutation.isPending) mutation.mutate(input);
    },
    isSubmitting: mutation.isPending,
  };
}
