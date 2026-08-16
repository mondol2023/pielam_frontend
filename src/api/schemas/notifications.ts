import { z } from 'zod';

import { count, flag, isoTimestamp, lenientArray, looseString, safeUrl } from './common';

/**
 * Notifications — `_serialize_notification()` in `apps/notify/views/pulse.py`.
 *
 * `action_url` is the field that matters here. It is stored on the row and
 * rendered straight into an `href` by `notifications.html`, and rows are created
 * by code paths that interpolate user-influenced values into it. Running it
 * through the scheme allowlist means a `javascript:` URL arrives as `null` and
 * the item renders as plain text rather than as a live link.
 */

/**
 * The backend's own vocabulary, kept as an open string.
 *
 * `notification_type` is a `CharField` with choices, but new types ship
 * regularly and an unknown one must degrade to the default icon rather than
 * fail the whole list. The union below is for exhaustive icon mapping, not for
 * validation — hence `NOTIFICATION_ICONS` having a fallback.
 */
export const notificationSchema = z.object({
  uuid: looseString,
  type: looseString,
  /** `'low' | 'normal' | 'high' | 'urgent'` server-side; open here for the same reason. */
  priority: looseString,
  title: looseString,
  message: looseString,
  /** Where the item navigates. `null` renders it as a non-interactive row. */
  action_url: safeUrl,
  /**
   * A Font Awesome class name, as stored by the backend (`fa-bell`, …).
   *
   * We no longer load Font Awesome — the class is meaningless as a class, but
   * it is still a usable *key*, so the UI maps it onto a first-party glyph.
   * Mapping in the component rather than transforming here keeps the schema a
   * faithful record of what the server said.
   */
  icon: looseString,
  is_read: flag,
  created_at: isoTimestamp,
  read_at: isoTimestamp,
});

export type Notification = z.infer<typeof notificationSchema>;

/** `/notifications/unread-count/` — polled, so it stays as small as it looks. */
export const unreadCountSchema = z.object({
  unread_count: count,
});

export type UnreadCount = z.infer<typeof unreadCountSchema>;

/** `/notifications/latest/` — the dropdown's payload, capped at 10 server-side. */
export const latestNotificationsSchema = z.object({
  unread_count: count,
  results: lenientArray(notificationSchema),
});

export type LatestNotifications = z.infer<typeof latestNotificationsSchema>;

/**
 * `POST /notifications/<uuid>/read/`.
 *
 * The response carries the recomputed `unread_count`, which is what makes the
 * optimistic badge update safe to reconcile against: the client decrements
 * immediately, then adopts the server's number when it lands, so two tabs
 * marking the same item read cannot double-decrement.
 */
export const markReadSchema = z.object({
  success: flag,
  uuid: looseString,
  unread_count: count,
});

export type MarkReadResult = z.infer<typeof markReadSchema>;

/** `POST /notifications/read-all/` — `marked_read` is how many rows changed. */
export const markAllReadSchema = z.object({
  success: flag,
  marked_read: count,
  unread_count: count,
});

export type MarkAllReadResult = z.infer<typeof markAllReadSchema>;
