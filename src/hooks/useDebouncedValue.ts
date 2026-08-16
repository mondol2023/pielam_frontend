import { useEffect, useState } from 'react';

/**
 * Trails `value` by `delayMs`, restarting the wait on every change.
 *
 * `search.html` debounced by holding a `let timer` in a closure and calling
 * `clearTimeout` at the top of the input handler. That works exactly until a
 * second control wants the same behaviour, at which point the pattern is copied
 * and one of the two copies forgets the clear. Expressing it as a value instead
 * of a callback also means the *rendered* state can distinguish "what the user
 * has typed" from "what we have asked the server about", which is what lets the
 * suggestion panel show a spinner for the gap between them.
 *
 * Debouncing here is a cost control, not just polish: the endpoint runs an
 * unindexed `icontains` across three joined tables, and an undebounced typeahead
 * turns one person typing a product name into a dozen of those.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    /*
     * A zero delay must apply synchronously rather than after a 0ms timeout.
     * Tests pass `0` to opt out of debouncing, and a macrotask hop would force
     * every one of them to wrap its assertions in `waitFor` for no reason.
     */
    if (delayMs <= 0) {
      setDebounced(value);
      return;
    }

    const id = window.setTimeout(() => setDebounced(value), delayMs);
    return () => {
      window.clearTimeout(id);
    };
  }, [value, delayMs]);

  return debounced;
}
