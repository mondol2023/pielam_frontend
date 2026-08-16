import type { RetryPolicy } from './types';

export const DEFAULT_RETRY_POLICY: RetryPolicy = Object.freeze({
  maxAttempts: 3,
  baseDelayMs: 300,
  maxDelayMs: 8_000,
  jitter: true,
});

/**
 * Exponential backoff with *full* jitter: `random(0, min(cap, base * 2^n))`.
 *
 * Plain exponential backoff synchronises clients — everyone whose request
 * failed during the same blip retries at the same instant, and the retry storm
 * finishes off a server that was recovering. Full jitter spreads them across
 * the whole window, which measurably beats the "equal jitter" variants for
 * completion time under contention.
 *
 * `random` is injected so tests assert exact delays instead of ranges.
 */
export function computeBackoffDelay(
  attempt: number,
  policy: RetryPolicy,
  random: () => number = Math.random,
): number {
  const exponent = Math.max(0, attempt - 1);
  // Cap the exponent before the shift: 2^1024 is Infinity, and Infinity * 0
  // (from a jitter roll of exactly 0) is NaN, which would become a NaN timeout.
  const uncapped = policy.baseDelayMs * 2 ** Math.min(exponent, 30);
  const ceiling = Math.min(uncapped, policy.maxDelayMs);
  return policy.jitter ? Math.floor(random() * ceiling) : ceiling;
}

/** Abort-aware sleep. Never leaves a dangling timer or listener. */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted === true) {
      reject(signal.reason as Error);
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort(): void {
      clearTimeout(timer);
      reject(signal?.reason as Error);
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function resolveRetryPolicy(
  override: false | Partial<RetryPolicy> | undefined,
  fallback: RetryPolicy,
): RetryPolicy | null {
  if (override === false) return null;
  if (override === undefined) return fallback;
  return { ...fallback, ...override };
}
