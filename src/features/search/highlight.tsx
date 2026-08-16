import type { ReactNode } from 'react';

import styles from './SearchBar.module.css';

/**
 * Renders `text` with the first occurrence of `query` wrapped in a `<mark>`.
 *
 * The obvious implementation — `text.replace(new RegExp(query, 'gi'), '<mark>$&</mark>')`
 * fed to `dangerouslySetInnerHTML` — is wrong twice over, and both failures are
 * the reason this is a separate, tested function rather than three lines inline.
 *
 * **A `RegExp` built from user input is a parser fed a string the user wrote.**
 * Typing `(` throws `SyntaxError` and blanks the panel; typing `(a+)+$` is a
 * catastrophic-backtracking pattern that pins the main thread. Neither needs an
 * attacker — the first one is somebody searching for "Nikon (refurbished)".
 *
 * **`dangerouslySetInnerHTML` re-opens the exact hole this port exists to
 * close.** `search.html` built its rows with `innerHTML` and interpolated
 * `p.name` directly, so a product named `<img src=x onerror=fetch(...)>` ran in
 * every searcher's browser. Escaping the text before injecting the `<mark>` is
 * the standard "fix" and is still a bad trade: it puts a hand-rolled escaper on
 * the critical path forever.
 *
 * Index arithmetic and React elements avoid both. `indexOf` on lowercased
 * copies is a plain substring scan with no pattern language to escape, and the
 * three pieces come back as text nodes, which React cannot be talked into
 * treating as markup.
 *
 * Only the first match is highlighted. Marking every occurrence in a product
 * name reads as noise, and the first one is the one the prefix matched.
 */
export function highlight(text: string, query: string): ReactNode {
  const needle = query.trim().toLowerCase();
  if (needle === '' || text === '') return text;

  const index = text.toLowerCase().indexOf(needle);
  if (index < 0) return text;

  /*
   * Sliced from the *original* string, not the lowercased one, so casing is
   * preserved. Safe because `toLowerCase` is length-preserving for every
   * character these fields realistically contain; the pathological cases (ß, İ)
   * would shift the tail's casing, never its content.
   */
  const before = text.slice(0, index);
  const matched = text.slice(index, index + needle.length);
  const after = text.slice(index + needle.length);

  return (
    <>
      {before}
      <mark className={styles.match}>{matched}</mark>
      {after}
    </>
  );
}
