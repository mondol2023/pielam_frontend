import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';

import { routes } from '../../app/routes';
import { Icon } from '../../components/icons';
import type { IconName } from '../../components/icons';
import { fadeUpItem, pressable, staggerContainer } from '../../lib/motion';

import { AccountActionsSection } from './AccountActionsSection';
import { ChangePasswordSection } from './ChangePasswordSection';
import { SessionsSection } from './SessionsSection';
import { TwoFactorSection } from './TwoFactorSection';

export type IdentitySection = 'overview' | 'password' | 'twoFactor' | 'sessions';

export interface IdentitySettingsPageProps {
  readonly initialSection: IdentitySection;
}

const TABS: ReadonlyArray<{ readonly id: IdentitySection; readonly label: string; readonly icon: IconName; readonly route: string }> = [
  { id: 'overview', label: 'Overview', icon: 'gear', route: routes.identitySettings },
  { id: 'password', label: 'Password', icon: 'key', route: routes.changePassword },
  { id: 'twoFactor', label: 'Two-Factor', icon: 'shield-halved', route: routes.setup2fa },
  { id: 'sessions', label: 'Sessions', icon: 'globe', route: routes.sessions },
];

/**
 * `backend/templates/security/identity_settings.html` (1439 lines) —
 * `IdentitySettingsView` only ever `render()`s that template, so there is no
 * JSON backing an "overview" data tab (badges, trust score, security alerts,
 * connected services — all HTML-only, several sections dead/commented-out in
 * the view itself). What *is* JSON is the set of action endpoints the
 * template's "Quick Actions" and "Security & Privacy Controls" cards link to
 * (`engine/profile_views/security_views.py`, `data_views.py`). So this page is
 * a shell over those actions: Overview is a non-data-driven hub (quick links
 * plus the account-actions danger zone), and Password / Two-Factor / Sessions
 * are real, live sections.
 *
 * `router.tsx` mounts this component four times, one per route, each with a
 * different `initialSection` — the active tab is read straight from that prop
 * rather than local state, and switching tabs is a real navigation
 * (`useNavigate`) so the URL and the visible section always agree.
 */
export function IdentitySettingsPage({ initialSection }: IdentitySettingsPageProps) {
  const navigate = useNavigate();

  return (
    <div className="mx-auto w-full max-w-[880px] px-[var(--content-pad)] py-[var(--spacing-2xl)]">
      <h1 className="m-0 mb-[var(--spacing-lg)] text-2xl font-black text-ink">Security Center</h1>

      <nav
        className="mb-[var(--spacing-xl)] flex flex-wrap gap-[var(--spacing-xs)] border-b border-border"
        aria-label="Security Center sections"
      >
        {TABS.map((tab) => (
          <motion.button
            key={tab.id}
            type="button"
            {...pressable}
            onClick={() => navigate(tab.route)}
            aria-current={initialSection === tab.id ? 'page' : undefined}
            className={
              'flex items-center gap-[var(--spacing-xs)] border-b-2 px-[var(--spacing-sm)] pb-[var(--spacing-sm)] pt-[var(--spacing-sm)] text-sm font-semibold transition-colors ' +
              (initialSection === tab.id
                ? 'border-brand text-ink'
                : 'border-transparent text-ink-muted hover:text-ink')
            }
          >
            <Icon name={tab.icon} size="1rem" />
            {tab.label}
          </motion.button>
        ))}
      </nav>

      {initialSection === 'overview' && <OverviewSection onNavigate={navigate} />}
      {initialSection === 'password' && <ChangePasswordSection />}
      {initialSection === 'twoFactor' && <TwoFactorSection />}
      {initialSection === 'sessions' && <SessionsSection />}
    </div>
  );
}

/* ── Overview: non-data-driven hub ─────────────────────────────────── */

interface QuickLink {
  readonly icon: IconName;
  readonly title: string;
  readonly description: string;
  readonly route: string;
}

const QUICK_LINKS: readonly QuickLink[] = [
  { icon: 'key', title: 'Change password', description: 'Update your account password.', route: routes.changePassword },
  {
    icon: 'shield-halved',
    title: 'Two-factor authentication',
    description: 'Add a second step to sign-in.',
    route: routes.setup2fa,
  },
  { icon: 'globe', title: 'Active sessions', description: 'See and end signed-in devices.', route: routes.sessions },
];

function OverviewSection({ onNavigate }: { readonly onNavigate: (path: string) => void }) {
  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[var(--spacing-md)]"
      >
        {QUICK_LINKS.map((link) => (
          <motion.button
            key={link.route}
            type="button"
            variants={fadeUpItem}
            {...pressable}
            onClick={() => onNavigate(link.route)}
            className="flex flex-col items-start gap-[var(--spacing-xs)] rounded-xl border border-border bg-surface p-[var(--spacing-lg)] text-left hover:border-brand"
          >
            <Icon name={link.icon} size="1.4rem" className="text-brand" />
            <span className="text-sm font-bold text-ink">{link.title}</span>
            <span className="text-xs text-ink-sub">{link.description}</span>
          </motion.button>
        ))}
      </motion.div>

      <AccountActionsSection />
    </div>
  );
}
