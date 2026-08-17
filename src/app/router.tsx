import { createBrowserRouter, Navigate } from 'react-router-dom';

import { AppShell } from '../components/layout';
import {
  BrandFormPage,
  BrandListPage,
  BrandProductsPage,
  CategoryFormPage,
  CategoryListPage,
  CategoryProductsPage,
  ProductDetailPage,
  ProductEditPage,
  ProductUploadPage,
  SubcategoryFormPage,
  SubcategoryListPage,
  SubcategoryProductsPage,
} from '../features/catalog';
import { DashboardPage } from '../features/dashboard';
import { FeedPage } from '../features/feed';
import { AboutPage, PrivacyPolicyPage, TermsOfServicePage } from '../features/legal';
import { NotificationsPage } from '../features/notifications';
import { IdentitySettingsPage } from '../features/security';

import { routes } from './routes';

/**
 * The router. Built once, outside any component, per `createBrowserRouter`'s own
 * contract — creating it during render would rebuild the whole tree's data
 * layer on every re-render of whatever imports it.
 *
 * One layout route on `AppShell`, per `routes.ts`'s header comment: a route this
 * plan has not ported yet is simply absent here, and the reverse proxy in front
 * of both apps sends the request on to Django instead. There is no catch-all —
 * adding one would swallow every unported page as a client 404 rather than
 * letting it fall through.
 */
export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      /*
       * `routes.discovery` ('/') is the marketplace grid — `discovery_engine.html`
       * — and has no JSON endpoint yet (see `api/schemas/discovery.ts`'s header),
       * so it is out of scope for this pass. `routes.home` ('/home') is the
       * activity feed, which is fully wired. Redirecting the index route there
       * keeps '/' from being a dead link while the grid itself waits on a
       * backend endpoint.
       */
      { path: routes.discovery, element: <Navigate to={routes.home} replace /> },
      { path: routes.home, element: <FeedPage /> },

      { path: routes.about, element: <AboutPage /> },
      { path: routes.privacyPolicy, element: <PrivacyPolicyPage /> },
      { path: routes.termsOfService, element: <TermsOfServicePage /> },

      { path: routes.dashboard, element: <DashboardPage /> },
      { path: routes.notifications, element: <NotificationsPage /> },

      /*
       * Four URLs, one component. `identity_settings.html` rendered every
       * section (password, 2FA, sessions, account actions) into a single page
       * with anchor links; `IdentitySettingsPage` keeps that shape as tabs and
       * reads which one to open initially from the route it was reached by,
       * rather than being four separate feature components with the same data
       * dependency.
       */
      { path: routes.identitySettings, element: <IdentitySettingsPage initialSection="overview" /> },
      { path: routes.changePassword, element: <IdentitySettingsPage initialSection="password" /> },
      { path: routes.sessions, element: <IdentitySettingsPage initialSection="sessions" /> },
      { path: routes.setup2fa, element: <IdentitySettingsPage initialSection="twoFactor" /> },

      /*
       * Product catalog management — brands, categories, subcategories,
       * products. See `features/catalog/index.ts`'s header: every route below
       * still renders a Django template server-side (`api/schemas/catalog.ts`),
       * so these pages render but their data calls fail until a JSON branch
       * ships — `ErrorState` says so rather than presenting a blank screen.
       */
      { path: routes.brandList, element: <BrandListPage /> },
      { path: routes.brandCreate, element: <BrandFormPage /> },
      { path: routes.brandProducts.pattern, element: <BrandProductsPage /> },
      { path: routes.brandEdit.pattern, element: <BrandFormPage /> },

      { path: routes.categoryList, element: <CategoryListPage /> },
      { path: routes.categoryCreate, element: <CategoryFormPage /> },
      { path: routes.categoryProducts.pattern, element: <CategoryProductsPage /> },
      { path: routes.categoryEdit.pattern, element: <CategoryFormPage /> },

      { path: routes.subcategoryList, element: <SubcategoryListPage /> },
      { path: routes.subcategoryCreate, element: <SubcategoryFormPage /> },
      { path: routes.subcategoryProducts.pattern, element: <SubcategoryProductsPage /> },
      { path: routes.subcategoryEdit.pattern, element: <SubcategoryFormPage /> },

      { path: routes.productUpload, element: <ProductUploadPage /> },
      { path: routes.productEdit.pattern, element: <ProductEditPage /> },
      { path: routes.productDetail.pattern, element: <ProductDetailPage /> },
    ],
  },
]);
