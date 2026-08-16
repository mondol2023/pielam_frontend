import { motion } from 'motion/react';

import { Icon, type IconName } from '../../components/icons';
import { isoDateTime, timeAgo } from '../../lib/format';
import { fadeUpItem, pressable } from '../../lib/motion';
import type { Notification } from '../../api';

/**
 * Maps the backend's `notification_type` vocabulary onto a first-party glyph.
 *
 * The server also sends an `icon` field (a Font Awesome class, e.g. `fa-bell`)
 * per `notificationSchema`'s header comment, but we no longer load Font
 * Awesome — it is meaningless as a class name here, so type is what drives the
 * glyph instead. Unlisted/future types fall through to `bell`.
 */
const TYPE_ICONS: Readonly<Record<string, IconName>> = {
  follow: 'user-plus',
  message: 'envelope',
  comment: 'circle-info',
  mention: 'tag',
  order: 'cart',
  system: 'gear',
};

function iconFor(type: string): IconName {
  return TYPE_ICONS[type] ?? 'bell';
}

const HIGH_PRIORITY = new Set(['high', 'urgent']);

export interface NotificationItemProps {
  readonly notification: Notification;
  readonly onMarkRead: (uuid: string) => void;
  readonly isMarkingRead: boolean;
}

/**
 * One row of `notifications.html`'s "pulse rail" — an unread node on a vertical
 * line, a type glyph, title/time, message, and (while unread) a dismiss action.
 *
 * `action_url` is `null` for a fraction of rows — see `safeUrl` in
 * `schemas/common.ts` — in which case the title renders as inert text instead
 * of a link, matching `notificationSchema`'s documented fallback.
 *
 * The link is a real `<a>`, not a router `<Link>`: `action_url` is server data
 * that can point anywhere in the app, including pages this SPA has not ported
 * yet, so it has to be a real navigation the same way `serverRoutes` are (see
 * `routes.ts`).
 */
export function NotificationItem({ notification, onMarkRead, isMarkingRead }: NotificationItemProps) {
  const { uuid, type, priority, title, message, action_url, is_read, created_at } = notification;
  const unread = !is_read;
  const highPriority = HIGH_PRIORITY.has(priority);

  const titleContent = (
    <>
      <Icon name={iconFor(type)} size="0.9rem" className="mt-[3px] shrink-0 text-ink-muted" />
      <span className="min-w-0 break-words">{title}</span>
    </>
  );

  return (
    <motion.li
      variants={fadeUpItem}
      className={
        'relative flex gap-[var(--spacing-sm)] rounded-lg border-b border-border px-1 py-[var(--spacing-md)] last:border-b-0' +
        (unread ? ' bg-brand/[0.06]' : '')
      }
    >
      <span className="flex w-[18px] shrink-0 justify-center self-stretch" aria-hidden="true">
        <span className="relative top-1 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-border bg-surface" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-[var(--spacing-sm)]">
          <p className="m-0 flex w-full min-w-0 items-start gap-[var(--spacing-xs)] text-[15px] font-semibold text-ink">
            {action_url === null ? (
              titleContent
            ) : (
              <a
                href={action_url}
                onClick={() => {
                  if (unread) onMarkRead(uuid);
                }}
                className="flex min-w-0 items-start gap-[var(--spacing-xs)] no-underline hover:underline"
              >
                {titleContent}
              </a>
            )}
          </p>
          <time
            dateTime={isoDateTime(created_at)}
            className="shrink-0 whitespace-nowrap font-mono text-xs text-ink-muted"
          >
            {timeAgo(created_at)}
          </time>
        </div>

        {message !== '' && <p className="m-0 mt-1 text-sm leading-relaxed text-ink-sub">{message}</p>}

        {(highPriority || unread) && (
          <div className="mt-[var(--spacing-xs)] flex flex-wrap items-center gap-[var(--spacing-sm)]">
            {highPriority && (
              <span className="rounded-md bg-danger-bg px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-wide text-danger">
                {priority}
              </span>
            )}
            {unread && (
              <motion.button
                type="button"
                {...pressable}
                onClick={() => onMarkRead(uuid)}
                disabled={isMarkingRead}
                className="text-xs font-medium text-ink-muted underline decoration-border underline-offset-2 hover:text-brand hover:decoration-brand disabled:opacity-50"
              >
                Mark as read
              </motion.button>
            )}
          </div>
        )}
      </div>

      {unread && (
        <span
          className="absolute left-[3px] top-[19px] h-[7px] w-[7px] rounded-full bg-brand"
          aria-hidden="true"
        />
      )}
    </motion.li>
  );
}
