import clsx from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import type { SearchResult } from '../../api';
import { discoveryWithQuery, routes } from '../../app/routes';
import { Icon } from '../../components/icons';
import { useOnClickOutside } from '../../hooks';
import { formatPrice } from '../../lib/format';
import { popoverVariants } from '../../lib/motion';
import { highlight } from './highlight';
import { searchIndex } from './searchIndex';
import { useProductSearch } from './useProductSearch';
import styles from './SearchBar.module.css';

/**
 * The sticky product typeahead, ported from `backend/templates/search.html`.
 *
 * The template's version had three defects that are not stylistic, and the
 * shape of this component is mostly a response to them.
 *
 * **1. It built rows with `innerHTML`.**
 *
 *     drop.innerHTML = data.map(p => `<div class="sri-name">${p.name}</div>…`).join('');
 *
 * `p.name`, `p.brand` and `p.category` are seller-controlled, so a product named
 * `<img src=x onerror=…>` executed in the browser of everyone who searched a
 * prefix of its name — stored XSS with the catalogue as the store. Nothing here
 * escapes anything: the fields are passed to React as children, and React does
 * not have a code path that turns a string into markup. The one field that is
 * still an active sink under React is `image`, because it lands in an `src`, and
 * that is scheme-checked in `api/schemas/search.ts` before it ever arrives.
 *
 * **2. Arrow keys moved DOM focus out of the input.**
 *
 *     if (e.key==='ArrowDown') { ki = Math.min(ki+1, items.length-1); items[ki]?.focus(); }
 *
 * Once focus was on a result, typing another character went nowhere — the user
 * had to press Escape or click back into the field to keep refining. This uses
 * the ARIA combobox pattern instead: focus stays in the input for the entire
 * interaction and the active option is named by `aria-activedescendant`, so the
 * highlight is a state value, not a focus location. Screen readers announce the
 * active option either way; the keyboard keeps working, which it did not before.
 *
 * **3. The outside-click check was an identity comparison** (`e.target !== inp`),
 * so clicking the magnifier icon inside the field closed the panel. See
 * `useOnClickOutside` for what replaced it.
 *
 * Options are still real `<a>` elements. `role="option"` on a link is unusual,
 * but the alternative — a `<div>` with an onClick — loses middle-click, ⌘-click,
 * "copy link address", and the status-bar preview of where the row goes. They
 * carry `tabIndex={-1}` so they never enter the tab order and never steal focus.
 */

export interface SearchBarProps {
  /** Initial input contents — the discovery page passes its `?q=` through. */
  readonly defaultValue?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly className?: string | undefined;
  /** Test seam. Falls back to the app's search client. */
  readonly debounceMs?: number | undefined;
}

/** One row in the panel. Recents, local suggestions and server rows share a list. */
type Option =
  | { readonly kind: 'term'; readonly id: string; readonly term: string; readonly recent: boolean }
  | { readonly kind: 'product'; readonly id: string; readonly product: SearchResult };

/** Local suggestions shown while the network catches up. */
const SUGGESTION_LIMIT = 6;

export function SearchBar({
  defaultValue = '',
  placeholder = 'Search products, brands, categories...',
  className,
  debounceMs,
}: SearchBarProps) {
  const navigate = useNavigate();
  const baseId = useId();
  const panelId = `${baseId}-panel`;

  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<ReadonlySet<string>>(() => new Set());

  const { results, isLoading, isError, isEmpty } = useProductSearch(value, {
    enabled: open,
    ...(debounceMs === undefined ? {} : { debounceMs }),
  });

  const trimmed = value.trim();

  /*
   * One flat, ordered list rather than three separately-navigable sections. The
   * keyboard cares about position, not provenance, and building the list once
   * means arrow handling is index arithmetic over a single array instead of a
   * cursor that has to know which group it is in.
   *
   * `open` is a dependency because `searchIndex.recent()` reads module state
   * that a *previous* submit mutated — without it, reopening the panel after a
   * search would show the recents list from before that search.
   */
  const options = useMemo<Option[]>(() => {
    if (!open) return [];

    if (trimmed === '') {
      return searchIndex
        .recent()
        .map((term) => ({ kind: 'term' as const, id: `recent:${term}`, term, recent: true }));
    }

    if (results.length > 0) {
      return results.map((product) => ({
        kind: 'product' as const,
        /*
         * Keyed by slug, which is the product's identity in the URL this row
         * navigates to. Index keys would reassign the active id to a different
         * product whenever the list reordered under an in-flight query.
         */
        id: `product:${product.slug}`,
        product,
      }));
    }

    /* No server rows yet — offer what this session has already seen. */
    return searchIndex.suggest(trimmed, SUGGESTION_LIMIT).map((match) => ({
      kind: 'term' as const,
      id: `suggest:${match.term}`,
      term: match.term,
      recent: false,
    }));
  }, [open, trimmed, results]);

  /*
   * The active *index* is derived, never stored. Storing it would need a reset
   * effect on every list change, and the window between the list updating and
   * the effect running is a render where the highlight points at the wrong row.
   * A stale id simply resolves to -1, which is the correct "nothing active".
   */
  const activeIndex = activeId === null ? -1 : options.findIndex((option) => option.id === activeId);
  const activeOption = activeIndex >= 0 ? options[activeIndex] : undefined;

  const close = useCallback(() => {
    setOpen(false);
    setActiveId(null);
  }, []);

  useOnClickOutside(open, [formRef], close);

  /*
   * Keep the highlighted row in view. With DOM focus pinned to the input the
   * browser will not scroll the list for us — that free behaviour is precisely
   * what the combobox pattern gives up, and this is the price of it.
   * `block: 'nearest'` scrolls only when the row is actually outside the panel,
   * so arrowing through visible rows does not jitter the list.
   */
  useEffect(() => {
    if (activeId === null) return;
    const panel = panelRef.current;
    if (panel === null) return;
    /*
     * `getElementById` rather than a CSS.escape'd `querySelector`: the id is
     * built from a product slug, and slugs contain characters that are legal in
     * an id but not in a selector.
     */
    document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const commitQuery = useCallback(
    (query: string) => {
      const term = query.trim();
      if (term === '') return;
      searchIndex.remember(term);
      close();
      inputRef.current?.blur();
      navigate(discoveryWithQuery(term));
    },
    [close, navigate],
  );

  const openProduct = useCallback(
    (product: SearchResult) => {
      /*
       * The typed query is remembered, not the product name. What the user
       * searched is the better predictor of what they will search next; the
       * product they landed on is already in the trie from `learn`.
       */
      if (trimmed !== '') searchIndex.remember(trimmed);
      close();
      inputRef.current?.blur();
      navigate(routes.productDetail.build(product.slug));
    },
    [close, navigate, trimmed],
  );

  const moveActive = useCallback(
    (delta: number) => {
      const count = options.length;
      if (count === 0) return;
      /*
       * Wraps. The template clamped at both ends, which meant ArrowUp from the
       * top did nothing at all — indistinguishable from a dropped keypress.
       * With nothing active, Down enters at the top and Up at the bottom; from
       * then on `+ count` before the modulo keeps it positive.
       */
      const next = activeIndex < 0 ? (delta > 0 ? 0 : count - 1) : (activeIndex + delta + count) % count;
      setActiveId(options[next]?.id ?? null);
    },
    [activeIndex, options],
  );

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!open) setOpen(true);
        else moveActive(1);
        break;

      case 'ArrowUp':
        event.preventDefault();
        if (open) moveActive(-1);
        break;

      case 'Enter':
        /*
         * Handled here rather than in `onSubmit` when a row is active, because
         * the form's default action is "search for the typed text" and that is
         * the wrong destination when the user has arrowed onto a product.
         */
        if (activeOption !== undefined) {
          event.preventDefault();
          if (activeOption.kind === 'product') openProduct(activeOption.product);
          else {
            setValue(activeOption.term);
            commitQuery(activeOption.term);
          }
        }
        break;

      case 'Escape':
        if (open) {
          /*
           * Exactly the case `useOnEscape` documents: a control that handles
           * Escape itself stops the event so the surface containing it — the
           * drawer, a modal — does not also close. First press closes the panel,
           * second clears the field.
           */
          event.stopPropagation();
          close();
        } else if (value !== '') {
          setValue('');
        }
        break;

      case 'Tab':
        close();
        break;

      default:
        break;
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    commitQuery(value);
  }

  function markBroken(key: string): void {
    setBrokenImages((previous) => {
      const next = new Set(previous);
      next.add(key);
      return next;
    });
  }

  const showPanel = open && (options.length > 0 || isLoading || isError || isEmpty);

  return (
    <div className={clsx(styles.section, className)}>
      <form
        ref={formRef}
        className={styles.form}
        role="search"
        action={routes.discovery}
        method="get"
        onSubmit={handleSubmit}
      >
        <div className={styles.wrap}>
          <Icon name="search" className={styles.leadingIcon} />

          <input
            ref={inputRef}
            /*
             * `type="search"`, not `text`: it gets the platform's search
             * semantics and, on iOS, a "Search" key on the software keyboard.
             * The UA's own clear button is suppressed in CSS so it does not sit
             * beside ours.
             */
            type="search"
            name="q"
            className={styles.input}
            value={value}
            placeholder={placeholder}
            aria-label="Search products"
            /* Suggestions come from the panel; the browser's own dropdown would cover it. */
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            role="combobox"
            aria-expanded={showPanel}
            aria-controls={panelId}
            aria-autocomplete="list"
            aria-activedescendant={activeOption?.id}
            onChange={(event) => {
              setValue(event.target.value);
              setOpen(true);
              /* A new query invalidates the highlight; nothing is active until re-chosen. */
              setActiveId(null);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
          />

          {value !== '' && (
            <button
              type="button"
              className={styles.clear}
              onClick={() => {
                setValue('');
                setActiveId(null);
                inputRef.current?.focus();
              }}
            >
              <Icon name="xmark" title="Clear search" />
            </button>
          )}

          <button type="submit" className={styles.submit}>
            <Icon name="arrow-right" title="Search" />
          </button>
        </div>

        {/*
         * AnimatePresence needs the conditional *inside* it, a `key` on the
         * direct child, and an `exit` variant — all three, or the exit animation
         * silently does not run. No per-option stagger: the list re-renders on
         * every keystroke, and staggered rows would read as the panel lagging
         * behind the typing.
         */}
        <AnimatePresence>
          {showPanel && (
            <motion.div
              key="panel"
              ref={panelRef}
              id={panelId}
              role="listbox"
              aria-label="Search suggestions"
              className={styles.panel}
              variants={popoverVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
            >
              {options.length > 0 && (
                <>
                  <div className={styles.groupLabel}>
                    {trimmed === ''
                      ? 'Recent searches'
                      : options[0]?.kind === 'product'
                        ? 'Products'
                        : 'Suggestions'}
                  </div>

                  {options.map((option) =>
                    option.kind === 'product' ? (
                      <ProductOption
                        key={option.id}
                        id={option.id}
                        product={option.product}
                        query={trimmed}
                        active={option.id === activeId}
                        imageBroken={brokenImages.has(option.id)}
                        onImageError={() => markBroken(option.id)}
                        onActivate={() => openProduct(option.product)}
                        onHover={() => setActiveId(option.id)}
                      />
                    ) : (
                      <TermOption
                        key={option.id}
                        id={option.id}
                        term={option.term}
                        recent={option.recent}
                        query={trimmed}
                        active={option.id === activeId}
                        onActivate={() => {
                          setValue(option.term);
                          commitQuery(option.term);
                        }}
                        onHover={() => setActiveId(option.id)}
                      />
                    ),
                  )}
                </>
              )}

              {options.length === 0 && isLoading && (
                <p className={styles.status}>
                  <Icon name="spinner" spin />
                  Searching…
                </p>
              )}

              {options.length === 0 && !isLoading && isError && (
                <p className={clsx(styles.status, styles.statusError)} role="alert">
                  <Icon name="circle-exclamation" />
                  Could not load results. Check your connection and try again.
                </p>
              )}

              {options.length === 0 && !isLoading && !isError && isEmpty && (
                <p className={styles.status}>
                  <Icon name="box-open" />
                  No products found
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </div>
  );
}

/* ── Rows ────────────────────────────────────────────────────────────── */

interface ProductOptionProps {
  readonly id: string;
  readonly product: SearchResult;
  readonly query: string;
  readonly active: boolean;
  readonly imageBroken: boolean;
  readonly onImageError: () => void;
  readonly onActivate: () => void;
  readonly onHover: () => void;
}

function ProductOption({
  id,
  product,
  query,
  active,
  imageBroken,
  onImageError,
  onActivate,
  onHover,
}: ProductOptionProps) {
  const price = formatPrice(product.selling_price);
  /* `image` is already `string | null` — scheme-checked at the schema boundary. */
  const showImage = product.image !== null && !imageBroken;

  const meta = [product.category, product.brand].filter((part) => part !== '').join(' · ');

  return (
    <Link
      id={id}
      role="option"
      aria-selected={active}
      /* Focus stays in the input; these are reachable by arrow key, not by Tab. */
      tabIndex={-1}
      to={routes.productDetail.build(product.slug)}
      className={clsx(styles.option, active && styles.optionActive)}
      onMouseMove={onHover}
      onClick={(event) => {
        /* Let the browser handle ⌘/ctrl/middle-click as a new tab. */
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        onActivate();
      }}
    >
      {showImage ? (
        <img
          className={styles.optionThumb}
          src={product.image ?? ''}
          alt=""
          loading="lazy"
          decoding="async"
          /*
           * The template pointed `onerror` at a static PNG. A first-party icon
           * needs no round trip, cannot itself 404 into a loop, and stays
           * visible under the CSP, which does not allow the old default asset's
           * host once this is served from the app origin.
           */
          onError={onImageError}
        />
      ) : (
        <span className={styles.optionThumb} aria-hidden="true">
          <Icon name="image" />
        </span>
      )}

      <span className={styles.optionBody}>
        <span className={styles.optionName}>{highlight(product.name, query)}</span>
        {meta !== '' && <span className={styles.optionMeta}>{meta}</span>}
      </span>

      {price !== null && <span className={styles.optionPrice}>{price}</span>}
    </Link>
  );
}

interface TermOptionProps {
  readonly id: string;
  readonly term: string;
  readonly recent: boolean;
  readonly query: string;
  readonly active: boolean;
  readonly onActivate: () => void;
  readonly onHover: () => void;
}

function TermOption({ id, term, recent, query, active, onActivate, onHover }: TermOptionProps) {
  return (
    <Link
      id={id}
      role="option"
      aria-selected={active}
      tabIndex={-1}
      to={discoveryWithQuery(term)}
      className={clsx(styles.option, active && styles.optionActive)}
      onMouseMove={onHover}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        onActivate();
      }}
    >
      <Icon
        name={recent ? 'clock-rotate-left' : 'search'}
        className={styles.optionTermIcon}
      />
      <span className={styles.optionBody}>
        <span className={styles.optionName}>{highlight(term, query)}</span>
      </span>
    </Link>
  );
}
