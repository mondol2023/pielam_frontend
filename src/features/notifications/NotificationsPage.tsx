import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { Icon } from '../../components/icons';
import { pressable, staggerContainer } from '../../lib/motion';

import { NotificationItem } from './NotificationItem';
import { useNotifications } from './useNotifications';

type Filter = 'all' | 'unread';

/**
 * `backend/templates/notify/notifications.html`, backed by `GET
 * /notifications/latest/`.
 *
 * The template paginates and lets the server filter by type; the JSON endpoint
 * does neither (see `useNotifications.ts`), so this page is the ten-most-recent
 * list with a client-side All/Unread toggle over that fixed set, rather than a
 * server-driven feed. An accepted scope limit, same shape as `DashboardPage`.
 */
export function NotificationsPage() {
  const { notifications, isLoading, isError, refetch, markRead, isMarkingRead, markAllRead, isMarkingAll } =
    useNotifications();
  const [filter, setFilter] = useState<Filter>('all');

  const unreadCount = notifications?.unread_count ?? 0;
  const results = notifications?.results ?? [];
  const visible = filter === 'unread' ? results.filter((item) => !item.is_read) : results;

  return (
    <div className="mx-auto w-full max-w-[720px] px-[var(--content-pad)] py-[var(--spacing-2xl)]">
      <div className="mb-[var(--spacing-lg)] flex flex-wrap items-center justify-between gap-[var(--spacing-sm)]">
        <div className="flex flex-wrap items-baseline gap-[var(--spacing-md)]">
          <h1 className="m-0 text-2xl font-black text-ink">Notifications</h1>
          {unreadCount > 0 && (
            <span className="inline-flex items-center gap-[var(--spacing-xs)] rounded-full bg-brand/10 px-3 py-1 font-mono text-xs font-semibold text-brand">
              <span className="relative flex h-[6px] w-[6px]" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-60" />
                <span className="relative inline-flex h-[6px] w-[6px] rounded-full bg-brand" />
              </span>
              {unreadCount} new
            </span>
          )}
        </div>

        <motion.button
          type="button"
          {...pressable}
          onClick={markAllRead}
          disabled={unreadCount === 0 || isMarkingAll}
          className="rounded-full border border-border px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-muted disabled:opacity-45 enabled:hover:border-brand enabled:hover:bg-brand/10 enabled:hover:text-brand"
        >
          Mark all as read
        </motion.button>
      </div>

      <nav className="mb-[var(--spacing-sm)] flex gap-[var(--spacing-lg)] border-b border-border" aria-label="Filter notifications">
        {(['all', 'unread'] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setFilter(option)}
            className={
              'border-b-2 pb-[var(--spacing-sm)] pt-[var(--spacing-sm)] text-sm capitalize transition-colors ' +
              (filter === option
                ? 'border-brand font-semibold text-ink'
                : 'border-transparent text-ink-muted hover:text-ink')
            }
          >
            {option}
          </button>
        ))}
      </nav>

      {isLoading && <NotificationsSkeleton />}

      {isError && !isLoading && (
        <div
          className="flex flex-col items-center gap-[var(--spacing-sm)] rounded-xl border border-border bg-surface p-[var(--spacing-2xl)] text-center"
          role="alert"
        >
          <Icon name="circle-exclamation" size="2rem" className="text-danger" />
          <p className="m-0 text-ink-sub">We could not load your notifications. It is usually the connection, not you.</p>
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
        <>
          {visible.length === 0 ? (
            <div className="flex flex-col items-center gap-[var(--spacing-sm)] rounded-xl border border-border bg-surface p-[var(--spacing-2xl)] text-center">
              <Icon name="satellite-dish" size="2rem" className="text-ink-muted" />
              <p className="m-0 font-semibold text-ink">
                {filter === 'unread' ? "You're all caught up" : 'All quiet'}
              </p>
              <p className="m-0 text-sm text-ink-sub">New activity will appear here the moment it happens.</p>
            </div>
          ) : (
            <motion.ul
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="m-0 list-none p-0"
            >
              <AnimatePresence initial={false}>
                {visible.map((notification) => (
                  <NotificationItem
                    key={notification.uuid}
                    notification={notification}
                    onMarkRead={markRead}
                    isMarkingRead={isMarkingRead(notification.uuid)}
                  />
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </>
      )}
    </div>
  );
}

/* ── Loading skeleton ───────────────────────────────────────────────── */

function NotificationsSkeleton() {
  return (
    <div className="flex flex-col gap-[var(--spacing-md)] py-[var(--spacing-sm)]" aria-busy="true" aria-live="polite">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex gap-[var(--spacing-sm)]" aria-hidden="true">
          <div className="h-[11px] w-[11px] shrink-0 animate-pulse rounded-full bg-surface-sunken" />
          <div className="flex-1">
            <div className="h-4 w-3/4 animate-pulse rounded bg-surface-sunken" />
            <div className="mt-2 h-3 w-full animate-pulse rounded bg-surface-sunken" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading your notifications…</span>
    </div>
  );
}
