import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { securityClient as defaultClient, type SecurityClient, type TwoFactorSetup } from '../../api';
import { useToast } from '../../components/ui';
import { securityErrorMessage } from './errorMessage';

/**
 * No JSON endpoint exposes whether 2FA is currently enabled: `is_2fa_enabled`
 * in `identity_settings.py` reads `request.session.get('2fa_enabled', False)`
 * — a session flag, not a `User` model field (that file has a literal
 * `# TODO: Add is_2fa_enabled field to User model`). So this hook can't fetch
 * "is 2FA on" as data. It tracks a page-load-scoped phase instead, always
 * starting at `'idle'` on mount regardless of the account's real state.
 */
export type TwoFactorPhase = 'idle' | 'setup' | 'enabled';

export interface UseTwoFactorOptions {
  readonly client?: SecurityClient | undefined;
}

export interface TwoFactorState {
  readonly phase: TwoFactorPhase;
  readonly setup: TwoFactorSetup | undefined;
  readonly isStarting: boolean;
  readonly isVerifying: boolean;
  readonly isDisabling: boolean;
  readonly startSetup: () => void;
  readonly cancelSetup: () => void;
  readonly verify: (code: string) => void;
  readonly disable: (password: string) => void;
}

export function useTwoFactor(options: UseTwoFactorOptions = {}): TwoFactorState {
  const { client = defaultClient } = options;
  const toast = useToast();
  const [phase, setPhase] = useState<TwoFactorPhase>('idle');

  const startMutation = useMutation({
    mutationFn: () => client.startTwoFactorSetup(),
    onSuccess: () => setPhase('setup'),
    onError: (error) => {
      toast.error(securityErrorMessage(error, 'Could not start two-factor setup.'));
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (code: string) => client.verifyTwoFactor(code),
    onSuccess: (result) => {
      if (result.success) {
        setPhase('enabled');
        toast.success(result.message === '' ? 'Two-factor authentication enabled.' : result.message);
      } else {
        toast.error(result.message === '' ? 'That code was not accepted.' : result.message);
      }
    },
    onError: (error) => {
      toast.error(securityErrorMessage(error, 'That code was not accepted.'));
    },
  });

  const disableMutation = useMutation({
    mutationFn: (password: string) => client.disableTwoFactor(password),
    onSuccess: (result) => {
      if (result.success) {
        setPhase('idle');
        toast.success(result.message === '' ? 'Two-factor authentication disabled.' : result.message);
      } else {
        toast.error(result.message === '' ? 'Could not disable two-factor authentication.' : result.message);
      }
    },
    onError: (error) => {
      toast.error(securityErrorMessage(error, 'Could not disable two-factor authentication.'));
    },
  });

  return {
    phase,
    setup: startMutation.data,
    isStarting: startMutation.isPending,
    isVerifying: verifyMutation.isPending,
    isDisabling: disableMutation.isPending,
    startSetup: () => {
      if (!startMutation.isPending) startMutation.mutate();
    },
    cancelSetup: () => setPhase('idle'),
    verify: (code) => {
      if (!verifyMutation.isPending) verifyMutation.mutate(code);
    },
    disable: (password) => {
      if (!disableMutation.isPending) disableMutation.mutate(password);
    },
  };
}
