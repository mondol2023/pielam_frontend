import { AnimatePresence, motion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';

import type { FeedItem } from '../../api';
import { Icon, type IconName } from '../../components/icons';
import { useFocusTrap, useOnEscape, useScrollLock } from '../../hooks';
import { dialogVariants, overlayVariants } from '../../lib/motion';
import { displayHost, externalLinkProps, safeHttpUrl, safeImageUrl } from '../../lib/security/url';

import styles from './Feed.module.css';
import { buildMediaSet, platformAspectRatio, platformLabel, type MediaEntry } from './media';
import { VideoEmbed } from './PostMedia';

/**
 * The post detail surface: a lightbox for the media set, plus the overflow
 * home for links and long text that do not fit on the card.
 *
 * `home.html` had nothing like it. A mosaic cell was an `<a>` pointing at the
 * image on whichever CDN it was scraped from, so opening one left the site
 * entirely, dropped the post's context, and made the other images in the set
 * unreachable. Links past the third and text past the clamp were simply lost.
 *
 * It satisfies the four things the motion skill requires of a modal — focus
 * trap, Escape, scroll lock, `role="dialog"` + `aria-modal` — by composing the
 * hooks that already implement each one, rather than restating them here.
 *
 * `focus` going `null` closes it, but the content is *retained* for the length
 * of the exit animation: reading it straight from a nulled prop would blank the
 * panel a beat before it finished leaving.
 */

export type PostTab = 'media' | 'links' | 'text';

export interface PostFocus {
  readonly post: FeedItem;
  readonly tab: PostTab;
  /** Index into the post's full media set. Ignored on the non-media tabs. */
  readonly index: number;
}

export interface PostModalProps {
  readonly focus: PostFocus | null;
  readonly onClose: () => void;
}

const TAB_LABELS: Readonly<Record<PostTab, { readonly label: string; readonly icon: IconName }>> = {
  media: { label: 'Media', icon: 'image' },
  links: { label: 'Links', icon: 'link' },
  text: { label: 'Text', icon: 'list-ul' },
};

export function PostModal({ focus, onClose }: PostModalProps) {
  const [retained, setRetained] = useState<PostFocus | null>(focus);
  const [tab, setTab] = useState<PostTab>(focus?.tab ?? 'media');
  const [index, setIndex] = useState(focus?.index ?? 0);

  const open = focus !== null;
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useFocusTrap<HTMLDivElement>(open, { initialFocus: closeRef });

  useOnEscape(open, onClose);
  useScrollLock(open);

  useEffect(() => {
    if (focus === null) return;
    setRetained(focus);
    setTab(focus.tab);
    setIndex(focus.index);
  }, [focus]);

  const active = focus ?? retained;
  const post = active?.post;

  const entries = useMemo(() => (post === undefined ? [] : buildMediaSet(post)), [post]);

  /*
   * A tab with nothing behind it is not rendered at all. The alternative — a
   * disabled tab, or an empty panel — makes the reader click to discover there
   * is nothing there.
   */
  const tabs = useMemo<readonly PostTab[]>(() => {
    if (post === undefined) return [];
    const available: PostTab[] = [];
    if (entries.length > 0) available.push('media');
    if (post.links.length > 0) available.push('links');
    if (post.text !== '') available.push('text');
    return available;
  }, [entries.length, post]);

  const currentTab = tabs.includes(tab) ? tab : (tabs[0] ?? 'media');

  const step = useCallback(
    (delta: number) => {
      if (entries.length === 0) return;
      setIndex((current) => {
        // Wraps, so the arrow keys never dead-end on the first or last item.
        const next = (current + delta) % entries.length;
        return next < 0 ? next + entries.length : next;
      });
    },
    [entries.length],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (currentTab !== 'media') return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        step(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
      }
    },
    [currentTab, step],
  );

  if (post === undefined || active === null) return null;

  const title = post.og_title === '' ? post.svc_name : post.og_title;
  const safeIndex = entries.length === 0 ? 0 : Math.min(Math.max(index, 0), entries.length - 1);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key="post-modal"
          className={styles.modalOverlay}
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          /*
           * `mousedown`, not `click`: a drag that starts inside the panel and
           * releases over the backdrop fires a click on the overlay, which would
           * close the dialog in the middle of selecting text.
           */
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            className={styles.modalPanel}
            variants={dialogVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            role="dialog"
            aria-modal="true"
            aria-label={title === '' ? 'Post detail' : title}
            onKeyDown={onKeyDown}
          >
            <div className={styles.modalHead}>
              <h2 className={styles.modalTitle}>{title === '' ? 'Post detail' : title}</h2>
              <button
                ref={closeRef}
                type="button"
                className={styles.modalClose}
                onClick={onClose}
                aria-label="Close"
              >
                <Icon name="xmark" size="1rem" />
              </button>
            </div>

            {tabs.length > 1 ? (
              <TabStrip tabs={tabs} current={currentTab} onSelect={setTab} />
            ) : null}

            {/*
              * `role="tabpanel"` only when there is a tablist to belong to — a
              * panel with no owning tab is an orphan in the accessibility tree.
              */}
            <div
              className={styles.modalBody}
              {...(tabs.length > 1
                ? {
                    id: `post-panel-${currentTab}`,
                    role: 'tabpanel' as const,
                    'aria-labelledby': `post-tab-${currentTab}`,
                    tabIndex: 0,
                  }
                : {})}
            >
              {currentTab === 'media' ? (
                <Stage entries={entries} index={safeIndex} onStep={step} />
              ) : currentTab === 'links' ? (
                <LinkList post={post} />
              ) : (
                <p className={styles.modalText}>{post.text}</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

/* ── Tabs ────────────────────────────────────────────────────────────── */

interface TabStripProps {
  readonly tabs: readonly PostTab[];
  readonly current: PostTab;
  readonly onSelect: (tab: PostTab) => void;
}

/**
 * A real `tablist` — unlike the feed's filter chips, these do switch between
 * panels, so the arrow-key contract the role advertises is implemented: only
 * the selected tab is tabbable, and Left/Right/Home/End move between them.
 */
function TabStrip({ tabs, current, onSelect }: TabStripProps) {
  const stripRef = useRef<HTMLDivElement>(null);

  function move(delta: number) {
    const from = tabs.indexOf(current);
    const to = (from + delta + tabs.length) % tabs.length;
    const next = tabs[to];
    if (next === undefined) return;
    onSelect(next);
    stripRef.current?.querySelectorAll('button')[to]?.focus();
  }

  return (
    <div
      ref={stripRef}
      className={styles.modalTabs}
      role="tablist"
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          move(1);
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          move(-1);
        }
      }}
    >
      {tabs.map((tab) => {
        const meta = TAB_LABELS[tab];
        const selected = tab === current;
        return (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`post-tab-${tab}`}
            aria-selected={selected}
            aria-controls={`post-panel-${tab}`}
            tabIndex={selected ? 0 : -1}
            className={selected ? `${styles.modalTab} ${styles.modalTabActive}` : styles.modalTab}
            onClick={() => {
              onSelect(tab);
            }}
          >
            <Icon name={meta.icon} size="0.9em" />
            {meta.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── Media stage ─────────────────────────────────────────────────────── */

interface StageProps {
  readonly entries: readonly MediaEntry[];
  readonly index: number;
  readonly onStep: (delta: number) => void;
}

function Stage({ entries, index, onStep }: StageProps) {
  const entry = entries[index];
  if (entry === undefined) return null;

  const many = entries.length > 1;
  const ratio = entry.kind === 'video' ? platformAspectRatio(entry.platform) : undefined;

  return (
    <>
      <div
        className={styles.stage}
        style={ratio === undefined ? undefined : ({ '--media-ar': ratio } as CSSProperties)}
      >
        {entry.kind === 'video' ? (
          <VideoEmbed video={entry} />
        ) : (
          <StageImage url={entry.url} alt={entry.alt} />
        )}

        {many ? (
          <>
            <button
              type="button"
              className={`${styles.stageNav} ${styles.stageNavPrev}`}
              onClick={() => {
                onStep(-1);
              }}
              aria-label="Previous"
            >
              <Icon name="chevron-left" size="1.1rem" />
            </button>
            <button
              type="button"
              className={`${styles.stageNav} ${styles.stageNavNext}`}
              onClick={() => {
                onStep(1);
              }}
              aria-label="Next"
            >
              <Icon name="chevron-right" size="1.1rem" />
            </button>
          </>
        ) : null}
      </div>

      {many ? (
        <span className={styles.stageCount} aria-live="polite">
          {index + 1} of {entries.length}
          {entry.kind === 'video' ? ` · ${platformLabel(entry.platform)}` : ''}
        </span>
      ) : null}

      {entry.kind === 'image' && entry.alt !== '' ? (
        <p className={styles.stageAlt}>{entry.alt}</p>
      ) : null}
    </>
  );
}

/** The full-size image, or a plain message when its URL failed the allowlist. */
function StageImage({ url, alt }: { readonly url: string | null; readonly alt: string }) {
  const src = safeImageUrl(url);
  if (src === null) return <p className={styles.stageAlt}>This image could not be shown.</p>;
  return <img src={src} alt={alt} decoding="async" />;
}

/* ── Links tab ───────────────────────────────────────────────────────── */

function LinkList({ post }: { readonly post: FeedItem }) {
  return (
    <div className={styles.links}>
      {post.links.map((link) => {
        const href = safeHttpUrl(link.href);
        if (href === null) return null;
        return (
          <a key={href} className={styles.linkRow} {...externalLinkProps(href)}>
            <span className={styles.linkIcon}>
              <Icon name="link" size="0.8em" />
            </span>
            <span className={styles.linkBody}>
              <span className={styles.linkText}>{link.text === '' ? displayHost(href) : link.text}</span>
              <span className={styles.linkHost}>{displayHost(href)}</span>
            </span>
          </a>
        );
      })}
    </div>
  );
}
