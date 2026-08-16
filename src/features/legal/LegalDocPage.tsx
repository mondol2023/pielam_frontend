import { motion } from 'motion/react';

import { revealVariants, revealViewport } from '../../lib/motion';

import type { LegalSection } from './content';

/**
 * The shared shell behind the Privacy Policy and Terms of Service pages —
 * `backend/templates/ponno/{privacy_policy,terms_of_service}.html`, which are
 * the same layout (hero, disclaimer note, table of contents, numbered
 * sections) with different copy. One component, two content modules, rather
 * than two near-identical page files drifting apart on a future edit.
 *
 * Each section reveals on scroll (`revealVariants` + `revealViewport`) instead
 * of all animating on mount — a fifteen-section legal document is exactly the
 * "large surface" these variants exist for, per their own doc comment.
 */
export function LegalDocPage({
  title,
  lastUpdated,
  sections,
}: {
  readonly title: string;
  readonly lastUpdated: string;
  readonly sections: readonly LegalSection[];
}) {
  return (
    <div className="mx-auto w-full max-w-[900px] px-[var(--content-pad)] py-[var(--spacing-2xl)]">
      <header className="mb-[var(--spacing-2xl)] rounded-2xl bg-[linear-gradient(135deg,var(--nav-bg-from),var(--nav-bg-to))] p-[var(--spacing-xl)] text-white shadow-lg">
        <h1 className="m-0 text-3xl font-black">{title}</h1>
        <p className="m-0 mt-1 text-sm text-white/85">Last updated: {lastUpdated}</p>
      </header>

      <div className="mb-[var(--spacing-2xl)] rounded-xl border border-warning/30 bg-warning-bg p-[var(--spacing-md)] text-sm text-[#7a5c00]">
        This page is a general-purpose template for the PIELAM platform. It is provided as a
        starting point and does not constitute legal advice — please have it reviewed by legal
        counsel before publishing, and adjust it to reflect actual practices and applicable law.
      </div>

      <nav
        aria-label="Table of contents"
        className="mb-[var(--spacing-2xl)] rounded-xl border border-border bg-surface p-[var(--spacing-lg)] shadow-sm"
      >
        <h2 className="m-0 mb-[var(--spacing-sm)] text-lg font-bold text-ink">Contents</h2>
        <ol className="m-0 columns-1 gap-[var(--spacing-xl)] pl-5 sm:columns-2">
          {sections.map((section) => (
            <li key={section.id} className="mb-[var(--spacing-xs)]">
              <a href={`#${section.id}`} className="text-sm text-brand no-underline hover:underline">
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex flex-col gap-[var(--spacing-md)]">
        {sections.map((section) => (
          <motion.section
            key={section.id}
            id={section.id}
            variants={revealVariants}
            initial="hidden"
            whileInView="visible"
            viewport={revealViewport}
            className="rounded-xl border border-border bg-surface p-[var(--spacing-lg)] shadow-sm"
          >
            <h2 className="m-0 mb-[var(--spacing-sm)] text-xl font-bold text-ink">{section.title}</h2>
            <div className="flex flex-col gap-[var(--spacing-sm)] text-ink-sub [&_li]:mb-1 [&_ul]:pl-5 [&_p]:leading-relaxed [&_li]:leading-relaxed">
              {section.body}
            </div>
          </motion.section>
        ))}
      </div>
    </div>
  );
}
