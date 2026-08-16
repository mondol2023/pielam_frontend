import { motion } from 'motion/react';

import { Icon } from '../../components/icons';
import { fadeUpItem, revealViewport, staggerContainer } from '../../lib/motion';

/**
 * `backend/templates/ponno/about.html`, as `routes.about`. The Django template
 * interpolates live counts (`total_brands`/`total_products`/`total_users`) with
 * static fallbacks — there is no JSON endpoint behind this page, and the
 * fallback copy *is* the only copy the template ever actually renders in
 * practice, so it is reproduced verbatim here rather than wired to a query.
 */
const STATS = [
  { label: 'Brands', value: '1,000+' },
  { label: 'Products', value: '10,000+' },
  { label: 'Members', value: '5,000+' },
] as const;

const CARDS = [
  {
    icon: 'search',
    title: 'Discover',
    body: 'Explore products across categories, brands, and subcategories with smart search and filtering.',
  },
  {
    icon: 'building',
    title: 'Sell',
    body: 'Create a brand profile, upload products, and reach customers directly on the platform.',
  },
  {
    icon: 'users',
    title: 'Connect',
    body: 'Follow brands and creators, rate products, and share what you find with your network.',
  },
] as const;

export function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-[var(--content-pad)] py-[var(--spacing-2xl)]">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-[var(--spacing-2xl)] rounded-2xl bg-[linear-gradient(135deg,var(--nav-bg-from),var(--nav-bg-to))] px-[var(--spacing-xl)] py-[var(--spacing-2xl)] text-center text-white shadow-lg"
      >
        <h1 className="m-0 mb-[var(--spacing-sm)] text-3xl font-black">About PIELAM</h1>
        <p className="mx-auto max-w-[700px] text-lg text-white/85">
          PIELAM is a discovery-driven marketplace connecting brands, sellers, and shoppers in
          one place — built to make finding and sharing products effortless.
        </p>
      </motion.section>

      <section className="mb-[var(--spacing-2xl)]">
        <h2 className="mb-[var(--spacing-md)] text-2xl font-bold text-ink">Who we are</h2>
        <p className="max-w-[820px] leading-relaxed text-ink-sub">
          PIELAM brings together product discovery, brands, and personal profiles into a single
          connected platform. Whether you&apos;re browsing categories, following your favorite
          brands, or building your own storefront, PIELAM is designed to make the experience
          simple and fast.
        </p>
      </section>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={revealViewport}
        className="mb-[var(--spacing-2xl)] flex flex-wrap justify-center gap-[var(--spacing-xl)] text-center"
      >
        {STATS.map((stat) => (
          <motion.div key={stat.label} variants={fadeUpItem}>
            <strong className="block text-2xl text-brand">{stat.value}</strong>
            <span className="text-sm text-ink-sub">{stat.label}</span>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={revealViewport}
        className="mb-[var(--spacing-2xl)] grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-[var(--spacing-lg)]"
      >
        {CARDS.map((card) => (
          <motion.div
            key={card.title}
            variants={fadeUpItem}
            className="rounded-xl border border-border bg-surface p-[var(--spacing-lg)] shadow-sm"
          >
            <Icon name={card.icon} size="1.75rem" className="mb-[var(--spacing-sm)] text-brand" />
            <h3 className="m-0 mb-[var(--spacing-xs)] text-xl font-bold text-ink">{card.title}</h3>
            <p className="m-0 leading-relaxed text-ink-sub">{card.body}</p>
          </motion.div>
        ))}
      </motion.div>

      <section className="mb-[var(--spacing-2xl)]">
        <h2 className="mb-[var(--spacing-md)] text-2xl font-bold text-ink">Our mission</h2>
        <p className="max-w-[820px] leading-relaxed text-ink-sub">
          We believe discovering great products should be simple, transparent, and enjoyable.
          PIELAM is built to bridge the gap between sellers and shoppers with an experience that
          feels personal, fast, and trustworthy.
        </p>
      </section>
    </div>
  );
}
