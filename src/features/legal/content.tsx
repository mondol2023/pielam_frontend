import type { ReactNode } from 'react';

/**
 * Static content for the legal pages, lifted verbatim (copy unchanged) from
 * `backend/templates/ponno/{privacy_policy,terms_of_service}.html`.
 *
 * These are content, not data — there is no API and none is coming, so the
 * text lives in a `.tsx` module rather than being fetched. Kept apart from the
 * page components so a copy edit is a content-only diff.
 */

export interface LegalSection {
  readonly id: string;
  readonly title: string;
  readonly body: ReactNode;
}

export const PRIVACY_POLICY_LAST_UPDATED = 'August 2026';

export const privacyPolicySections: readonly LegalSection[] = [
  {
    id: 'information-we-collect',
    title: '1. Information We Collect',
    body: (
      <>
        <p>When you use PIELAM, we may collect the following types of information:</p>
        <ul>
          <li>
            <strong>Account information</strong> — name, email address, phone number, password,
            and profile details you provide when signing up.
          </li>
          <li>
            <strong>Profile content</strong> — photos, bio, tagline, location, and other
            information you add to your public or business profile.
          </li>
          <li>
            <strong>Marketplace activity</strong> — products you view, save, rate, share, or
            upload, and brands/categories you follow.
          </li>
          <li>
            <strong>Transaction information</strong> — order details, shipping information, and
            payment confirmation (payment card details are processed by our payment providers and
            are not stored on our servers).
          </li>
          <li>
            <strong>Device &amp; usage data</strong> — IP address, browser type, device
            identifiers, pages visited, and interaction logs.
          </li>
          <li>
            <strong>Communications</strong> — messages you send to us, such as support requests
            or verification codes (OTP) sent via SMS or email.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'how-we-use-information',
    title: '2. How We Use Information',
    body: (
      <>
        <p>We use the information we collect to:</p>
        <ul>
          <li>Create and maintain your account and public/business profile.</li>
          <li>Operate core features such as product discovery, search, wishlists, ratings, and sharing.</li>
          <li>Process verification (OTP), sign-in, and password recovery requests.</li>
          <li>Send transactional notifications, welcome emails, and service updates.</li>
          <li>Personalize content and improve the discovery/recommendation experience.</li>
          <li>Monitor, secure, and troubleshoot the platform, and prevent fraud or abuse.</li>
          <li>Comply with legal obligations and enforce our Terms of Service.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'cookies',
    title: '3. Cookies & Tracking Technologies',
    body: (
      <p>
        We use cookies and similar technologies (such as local storage) to keep you signed in,
        remember preferences, and understand how the platform is used. You can control cookies
        through your browser settings; disabling them may limit some features of the site.
      </p>
    ),
  },
  {
    id: 'sharing',
    title: '4. How We Share Information',
    body: (
      <>
        <p>We do not sell your personal information. We may share information with:</p>
        <ul>
          <li>
            <strong>Other users</strong> — information you choose to make public, such as your
            profile, products, brand pages, or reviews.
          </li>
          <li>
            <strong>Service providers</strong> — hosting, SMS/email delivery (e.g. OTP
            providers), analytics, and payment processing partners who help us operate PIELAM.
          </li>
          <li>
            <strong>Legal &amp; safety</strong> — when required by law, to enforce our policies,
            or to protect the rights, property, or safety of PIELAM, our users, or the public.
          </li>
          <li>
            <strong>Business transfers</strong> — in connection with a merger, acquisition, or
            sale of assets, subject to this policy.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'data-retention',
    title: '5. Data Retention',
    body: (
      <p>
        We retain personal information for as long as your account is active or as needed to
        provide our services, comply with legal obligations, resolve disputes, and enforce our
        agreements. When information is no longer needed, we delete or anonymize it.
      </p>
    ),
  },
  {
    id: 'your-rights',
    title: '6. Your Rights & Choices',
    body: (
      <>
        <p>Depending on your location, you may have the right to:</p>
        <ul>
          <li>Access, correct, or update your personal information via your account settings.</li>
          <li>Request deletion of your account and associated data.</li>
          <li>Object to or restrict certain processing of your information.</li>
          <li>Request a copy of the data we hold about you.</li>
          <li>Withdraw consent where processing is based on consent (e.g. marketing emails).</li>
        </ul>
        <p>To exercise these rights, contact us using the details in the &ldquo;Contact Us&rdquo; section below.</p>
      </>
    ),
  },
  {
    id: 'security',
    title: '7. Data Security',
    body: (
      <p>
        We use reasonable technical and organizational measures — such as encrypted connections,
        access controls, and password hashing — to protect your information. However, no method
        of transmission or storage is 100% secure, and we cannot guarantee absolute security.
      </p>
    ),
  },
  {
    id: 'childrens-privacy',
    title: "8. Children's Privacy",
    body: (
      <p>
        PIELAM is not intended for children under 13 (or the minimum age required in your
        jurisdiction). We do not knowingly collect personal information from children. If you
        believe a child has provided us with personal information, please contact us so we can
        remove it.
      </p>
    ),
  },
  {
    id: 'changes',
    title: '9. Changes to This Policy',
    body: (
      <p>
        We may update this Privacy Policy from time to time. We will notify you of material
        changes by posting the updated policy on this page with a new &ldquo;Last updated&rdquo;
        date, and, where appropriate, through additional notice such as email or an in-app
        notification.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '10. Contact Us',
    body: (
      <p>
        If you have questions about this Privacy Policy or how we handle your data, please
        contact us at <strong>privacy@pielam.com</strong>.
      </p>
    ),
  },
];

export const TERMS_OF_SERVICE_LAST_UPDATED = 'August 2026';

export const termsOfServiceSections: readonly LegalSection[] = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    body: (
      <p>
        By accessing or using PIELAM (the &ldquo;Platform&rdquo;), including browsing products,
        creating an account, uploading a brand or product listing, or making a purchase, you
        agree to be bound by these Terms of Service (&ldquo;Terms&rdquo;). If you do not agree to
        these Terms, please do not use the Platform.
      </p>
    ),
  },
  {
    id: 'eligibility',
    title: '2. Eligibility',
    body: (
      <p>
        You must be at least 18 years old, or the age of majority in your jurisdiction, to
        create an account or make a purchase on PIELAM. By using the Platform, you represent that
        you meet this requirement and that all information you provide is accurate and current.
      </p>
    ),
  },
  {
    id: 'accounts',
    title: '3. Accounts & Security',
    body: (
      <ul>
        <li>You are responsible for maintaining the confidentiality of your account credentials, including any OTP codes sent to you.</li>
        <li>You are responsible for all activity that occurs under your account.</li>
        <li>Notify us immediately at the contact details below if you suspect unauthorized use of your account.</li>
        <li>We reserve the right to suspend or terminate accounts that provide false information or violate these Terms.</li>
      </ul>
    ),
  },
  {
    id: 'marketplace',
    title: '4. Marketplace & Content',
    body: (
      <>
        <p>
          PIELAM allows users and brands to create profiles, upload products, and share content
          such as images, descriptions, and reviews (&ldquo;User Content&rdquo;). By posting User
          Content, you:
        </p>
        <ul>
          <li>Confirm that you own the content or have the right to share it.</li>
          <li>
            Grant PIELAM a non-exclusive, worldwide, royalty-free license to host, display, and
            distribute that content on the Platform for the purpose of operating our services.
          </li>
          <li>Agree not to post content that is false, misleading, infringing, defamatory, or otherwise unlawful.</li>
        </ul>
        <p>
          PIELAM may remove any listing, review, or profile content that violates these Terms or
          applicable law, at our discretion and without prior notice.
        </p>
      </>
    ),
  },
  {
    id: 'orders-payments',
    title: '5. Orders & Payments',
    body: (
      <ul>
        <li>Product prices, availability, and descriptions are set by the listing seller/brand and may change without notice.</li>
        <li>Payments are processed through third-party payment providers; PIELAM does not store your full payment card details.</li>
        <li>Orders are subject to acceptance, and we reserve the right to cancel or refuse any order at our discretion (e.g. suspected fraud, pricing errors, or stock unavailability).</li>
        <li>Shipping times, return policies, and warranties are governed by the individual seller/brand unless otherwise stated.</li>
      </ul>
    ),
  },
  {
    id: 'user-conduct',
    title: '6. Acceptable Use',
    body: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>Use the Platform for any unlawful purpose or in violation of these Terms.</li>
          <li>Upload malicious code, attempt to breach security, or interfere with the Platform's operation.</li>
          <li>Scrape, harvest, or misuse data from the Platform without authorization.</li>
          <li>Impersonate any person or entity, or misrepresent your affiliation with a brand.</li>
          <li>Post spam, fraudulent listings, counterfeit products, or content that infringes on third-party rights.</li>
          <li>Harass, abuse, or harm other users, including through reviews or messages.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'intellectual-property',
    title: '7. Intellectual Property',
    body: (
      <p>
        The PIELAM name, logo, platform design, and underlying software are the property of
        PIELAM and protected by applicable intellectual property laws. Except for User Content,
        you may not copy, modify, distribute, or create derivative works from the Platform
        without our prior written consent.
      </p>
    ),
  },
  {
    id: 'third-party',
    title: '8. Third-Party Services',
    body: (
      <p>
        PIELAM integrates with third-party services (e.g. payment processors, SMS/OTP providers,
        social sign-in). Your use of those services may be subject to their own terms and privacy
        policies, and PIELAM is not responsible for the practices of third parties.
      </p>
    ),
  },
  {
    id: 'termination',
    title: '9. Suspension & Termination',
    body: (
      <p>
        We may suspend or terminate your account or access to the Platform at any time, with or
        without notice, if we believe you have violated these Terms, engaged in fraudulent or
        harmful activity, or for any other reason at our discretion. You may also close your
        account at any time via your account settings or by contacting us.
      </p>
    ),
  },
  {
    id: 'disclaimers',
    title: '10. Disclaimers',
    body: (
      <p>
        The Platform is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without
        warranties of any kind, whether express or implied, including but not limited to
        warranties of merchantability, fitness for a particular purpose, and non-infringement.
        PIELAM does not guarantee that the Platform will be uninterrupted, secure, or error-free,
        or that products listed by third-party sellers/brands will meet your expectations.
      </p>
    ),
  },
  {
    id: 'liability',
    title: '11. Limitation of Liability',
    body: (
      <p>
        To the fullest extent permitted by law, PIELAM and its affiliates shall not be liable
        for any indirect, incidental, special, consequential, or punitive damages, or any loss
        of profits, data, or goodwill, arising from your use of or inability to use the Platform,
        even if we have been advised of the possibility of such damages.
      </p>
    ),
  },
  {
    id: 'indemnification',
    title: '12. Indemnification',
    body: (
      <p>
        You agree to indemnify and hold harmless PIELAM, its affiliates, and their respective
        officers, employees, and agents from any claims, damages, liabilities, and expenses
        (including reasonable legal fees) arising from your use of the Platform, your User
        Content, or your violation of these Terms.
      </p>
    ),
  },
  {
    id: 'changes-to-terms',
    title: '13. Changes to These Terms',
    body: (
      <p>
        We may update these Terms from time to time. We will post the updated Terms on this page
        with a new &ldquo;Last updated&rdquo; date and, where appropriate, provide additional
        notice (such as email or an in-app notification). Continued use of the Platform after
        changes take effect constitutes acceptance of the revised Terms.
      </p>
    ),
  },
  {
    id: 'governing-law',
    title: '14. Governing Law',
    body: (
      <p>
        These Terms are governed by the laws of the jurisdiction in which PIELAM operates,
        without regard to conflict-of-law principles. Any disputes arising from these Terms or
        your use of the Platform shall be subject to the exclusive jurisdiction of the competent
        courts in that jurisdiction, unless otherwise required by applicable law.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '15. Contact Us',
    body: (
      <p>
        If you have questions about these Terms of Service, please contact us at{' '}
        <strong>legal@pielam.com</strong>.
      </p>
    ),
  },
];
