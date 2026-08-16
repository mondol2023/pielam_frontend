import { LegalDocPage } from './LegalDocPage';
import { PRIVACY_POLICY_LAST_UPDATED, privacyPolicySections } from './content';

/** `backend/templates/ponno/privacy_policy.html`, as `routes.privacyPolicy`. */
export function PrivacyPolicyPage() {
  return (
    <LegalDocPage
      title="Privacy Policy"
      lastUpdated={PRIVACY_POLICY_LAST_UPDATED}
      sections={privacyPolicySections}
    />
  );
}
