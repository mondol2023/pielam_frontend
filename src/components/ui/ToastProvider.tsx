import { AnimatePresence, motion } from 'motion/react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { toastVariants } from '../../lib/motion';
import { Icon, type IconName } from '../icons';

import styles from './Toast.module.css';

/**
 * Transient messages.
 *
 * `home.html` did this with a module-level `toast(msg)` that created a `<div>`,
 * appended it to a fixed shelf, and removed it 3.2 seconds later. Three problems
 * with that, all of which this file exists to fix:
 *
 * **It was unbounded.** A failing endpoint retried in a loop filled the shelf
 * until it covered the page. The queue here is capped at {@link MAX_VISIBLE};
 * the oldest is dropped to make room, which is the behaviour a reader expects
 * anyway — the newest message is the relevant one.
 *
 * **It leaked timers.** The `setTimeout` held a reference to a detached node
 * after a navigation, and nothing ever cleared it. Each toast owns its timer
 * through an effect here, so unmounting cancels it.
 *
 * **It was not announced.** `aria-live="polite"` was on the shelf, but the shelf
 * pre-existed the message and screen readers announce *insertions* into a live
 * region — which is only reliable when the region is present and empty first.
 * That is preserved: the shelf renders unconditionally, empty, and toasts are
 * inserted into it.
 */

export type ToastTone = 'neutral' | 'success' | 'error';

export interface Toast {
  readonly id: string;
  readonly message: string;
  readonly tone: ToastTone;
}

export interface ToastApi {
  /** Shows a message. Returns its id so a caller can dismiss it early. */
  show: (message: string, tone?: ToastTone) => string;
  success: (message: string) => string;
  error: (message: string) => string;
  dismiss: (id: string) => void;
}

/** Matches the template's 3.2s. Long enough to read a sentence, short enough not to nag. */
export const TOAST_DURATION_MS = 3_200;

/** Above this, the shelf becomes a wall rather than a notification. */
export const MAX_VISIBLE = 4;

const TONE_ICONS: Readonly<Record<ToastTone, IconName>> = {
  neutral: 'circle-info',
  success: 'circle-check',
  error: 'circle-exclamation',
};

/*
 * No default value. A `useToast()` outside the provider is a wiring mistake, and
 * a no-op default would hide it behind messages that silently never appear.
 */
const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (api === null) {
    throw new Error('useToast must be used inside <ToastProvider>.');
  }
  return api;
}

export function ToastProvider({ children }: { readonly children: ReactNode }) {
  const [toasts, setToasts] = useState<readonly Toast[]>([]);

  /*
   * A counter, not `crypto.randomUUID()` or `Date.now()`. Two toasts raised in
   * the same tick get the same timestamp, and duplicate React keys inside
   * `AnimatePresence` make exit animations target the wrong element.
   */
  const nextId = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback((message: string, tone: ToastTone = 'neutral'): string => {
    nextId.current += 1;
    const id = `toast-${nextId.current}`;
    setToasts((current) => [...current, { id, message, tone }].slice(-MAX_VISIBLE));
    return id;
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (message: string) => show(message, 'success'),
      error: (message: string) => show(message, 'error'),
      dismiss,
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/*
       * `mode="sync"` (not `wait`): toasts stack, and an outgoing one must not
       * hold up the arrival of the next. The wrapper is the persistent shelf and
       * the live region; only its children come and go.
       */}
      <div className={styles.shelf} role="status" aria-live="polite" aria-atomic="false">
        <AnimatePresence mode="sync" initial={false}>
          {toasts.map((toast) => (
            <ToastRow key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

function ToastRow({
  toast,
  onDismiss,
}: {
  readonly toast: Toast;
  readonly onDismiss: (id: string) => void;
}) {
  const { id } = toast;

  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(id), TOAST_DURATION_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [id, onDismiss]);

  return (
    <motion.div
      layout
      className={`${styles.toast} ${toast.tone === 'success' ? styles.success : ''} ${
        toast.tone === 'error' ? styles.error : ''
      }`}
      variants={toastVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      <Icon className={styles.icon} name={TONE_ICONS[toast.tone]} />
      <span className={styles.message}>{toast.message}</span>
      <button
        type="button"
        className={styles.dismiss}
        onClick={() => onDismiss(id)}
        aria-label="Dismiss notification"
      >
        <Icon name="xmark" size={14} />
      </button>
    </motion.div>
  );
}
