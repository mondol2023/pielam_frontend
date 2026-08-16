import { motion } from 'motion/react';

import { Icon } from '../../components/icons';
import { fadeUpItem, staggerContainer } from '../../lib/motion';

import { useSessions } from './useSessions';

function formatExpiry(iso: string | null): string {
  if (iso === null) return 'unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

/** `GET /engine/security/sessions/` + terminate — see `useSessions.ts`. */
export function SessionsSection() {
  const { sessions, isLoading, isError, refetch, terminate, isTerminating } = useSessions();
  const rows = sessions?.sessions ?? [];

  return (
    <div className="flex flex-col gap-[var(--spacing-md)]">
      <div>
        <h2 className="m-0 text-lg font-bold text-ink">Active sessions</h2>
        <p className="m-0 mt-1 text-sm text-ink-sub">
          Devices and browsers currently signed in to your account.
        </p>
      </div>

      {isLoading && (
        <div className="flex flex-col gap-[var(--spacing-sm)]" aria-busy="true" aria-live="polite">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-xl bg-surface-sunken" aria-hidden="true" />
          ))}
          <span className="sr-only">Loading your sessions…</span>
        </div>
      )}

      {isError && !isLoading && (
        <div
          className="flex flex-col items-center gap-[var(--spacing-sm)] rounded-xl border border-border bg-surface p-[var(--spacing-xl)] text-center"
          role="alert"
        >
          <Icon name="circle-exclamation" size="1.5rem" className="text-danger" />
          <p className="m-0 text-sm text-ink-sub">We could not load your sessions.</p>
          <button
            type="button"
            onClick={refetch}
            className="rounded-full bg-brand px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && !isError && (
        <motion.ul
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="m-0 flex list-none flex-col gap-[var(--spacing-sm)] p-0"
        >
          {rows.map((session) => (
            <motion.li
              key={session.session_key}
              variants={fadeUpItem}
              className="flex items-center justify-between gap-[var(--spacing-md)] rounded-xl border border-border bg-surface px-[var(--spacing-md)] py-[var(--spacing-sm)]"
            >
              <div className="flex items-center gap-[var(--spacing-sm)]">
                <Icon name="globe" size="1.2rem" className="shrink-0 text-ink-muted" />
                <div>
                  <div className="flex flex-wrap items-center gap-[var(--spacing-xs)] text-sm font-semibold text-ink">
                    {session.ip_address}
                    {session.is_current && (
                      <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
                        This device
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-ink-sub">{session.user_agent}</div>
                  <div className="text-xs text-ink-muted">Expires {formatExpiry(session.expire_date)}</div>
                </div>
              </div>

              {!session.is_current && (
                <button
                  type="button"
                  onClick={() => terminate(session.session_key)}
                  disabled={isTerminating(session.session_key)}
                  className="shrink-0 rounded-full border border-danger px-[var(--spacing-sm)] py-[var(--spacing-xs)] text-xs font-semibold text-danger disabled:opacity-45"
                >
                  {isTerminating(session.session_key) ? 'Ending…' : 'End session'}
                </button>
              )}
            </motion.li>
          ))}

          {rows.length === 0 && (
            <li className="rounded-xl border border-border bg-surface p-[var(--spacing-xl)] text-center text-sm text-ink-sub">
              No active sessions found.
            </li>
          )}
        </motion.ul>
      )}
    </div>
  );
}
