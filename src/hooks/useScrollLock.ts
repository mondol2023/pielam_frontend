import { useEffect } from 'react';

/**
 * Freezes background scrolling while an overlay is open.
 *
 * `base.html` did this inline: `document.body.style.overflow = 'hidden'` on open,
 * `''` on close. That is correct only while exactly one thing can be open. The
 * moment a modal opens over the drawer, whichever closes *first* restores
 * scrolling underneath the one still showing — and the second close then writes
 * `''` over whatever the page originally had.
 *
 * So the lock is refcounted at module scope. The first acquirer records the
 * previous inline value and applies the lock; the last releaser puts the recorded
 * value back. Everyone in between only moves the counter.
 *
 * The layout-shift half of the problem is handled once in `global.css` with
 * `scrollbar-gutter: stable`, which reserves the scrollbar's width permanently.
 * That is why nothing here compensates with padding: there is no width to
 * compensate for.
 */

let lockCount = 0;
/** The inline `overflow` value from before the first lock, restored by the last release. */
let previousOverflow = '';

function acquire(): void {
  if (typeof document === 'undefined') return;
  if (lockCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  lockCount += 1;
}

function release(): void {
  if (typeof document === 'undefined') return;
  if (lockCount === 0) return;
  lockCount -= 1;
  if (lockCount === 0) {
    document.body.style.overflow = previousOverflow;
  }
}

/**
 * Holds a scroll lock for as long as `locked` is true.
 *
 * @param locked whether this consumer currently wants the page frozen
 */
export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    acquire();
    return release;
  }, [locked]);
}
