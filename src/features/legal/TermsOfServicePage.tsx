import { LegalDocPage } from './LegalDocPage';
import { TERMS_OF_SERVICE_LAST_UPDATED, termsOfServiceSections } from './content';

/** `backend/templates/ponno/terms_of_service.html`, as `routes.termsOfService`. */
export function TermsOfServicePage() {
  return (
    <LegalDocPage
      title="Terms of Service"
      lastUpdated={TERMS_OF_SERVICE_LAST_UPDATED}
      sections={termsOfServiceSections}
    />
  );
}
