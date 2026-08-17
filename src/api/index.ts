/**
 * The API layer's public surface.
 *
 * Components import from `../api`, never from `../api/clients/feed` or
 * `../api/schemas/feed`. That keeps the internal file layout free to change and,
 * more usefully, makes the dependency direction visible in a grep: anything
 * importing a deep path is reaching past the boundary.
 *
 * The concrete `httpClient` is exported for the composition root only —
 * `main.tsx` wires it into the query client. Features take an `HttpClient` or
 * one of the resource clients, and neither knows it exists.
 */

export { endpoints, type Endpoints } from './endpoints';
export { httpClient, onUnauthorized } from './httpClient';
export {
  queryKeys,
  discoveryFilterKey,
  profileProductFilters,
  catalogListFilters,
  type DiscoveryFilterKey,
  type ProfileProductFilters,
  type CatalogListFilters,
  type QueryKeys,
} from './queryKeys';

/* ── Clients ─────────────────────────────────────────────────────────── */

export {
  createSearchClient,
  searchClient,
  MIN_SEARCH_LENGTH,
  MAX_SEARCH_LENGTH,
  type SearchClient,
  type SearchOptions,
} from './clients/search';

export {
  createFeedClient,
  feedClient,
  feedItemKey,
  nextCursorOf,
  FEED_PAGE_SIZE,
  FEED_PAGE_SIZE_MAX,
  type EngineFeedOptions,
  type FeedClient,
  type FeedPageOptions,
} from './clients/feed';

export {
  createNotificationsClient,
  notificationsClient,
  type NotificationsClient,
} from './clients/notifications';

export {
  createProductsClient,
  productsClient,
  MIN_RATING,
  MAX_RATING,
  type ProductsClient,
} from './clients/products';

export {
  createProfileClient,
  profileClient,
  PROFILE_PRODUCT_SORTS,
  type ProfileClient,
  type ProfilePageOptions,
  type ProfileProductSort,
  type ProfileProductsOptions,
} from './clients/profile';

export { createDashboardClient, dashboardClient, type DashboardClient } from './clients/dashboard';

export {
  createBrandsClient,
  brandsClient,
  createCategoriesClient,
  categoriesClient,
  createSubcategoriesClient,
  subcategoriesClient,
  createProductsCatalogClient,
  productsCatalogClient,
  buildCatalogFormData,
  type BrandsClient,
  type CategoriesClient,
  type SubcategoriesClient,
  type ProductsCatalogClient,
  type CatalogListOptions,
} from './clients/catalog';

export {
  createSecurityClient,
  securityClient,
  type AccountActionInput,
  type ChangePasswordInput,
  type SecurityClient,
} from './clients/security';

/* ── Types ───────────────────────────────────────────────────────────── */

export type { SearchResult } from './schemas/search';
export {
  FEED_TYPES,
  isFeedType,
  type FeedImage,
  type FeedItem,
  type FeedLink,
  type FeedPage,
  type FeedType,
  type VideoInfo,
} from './schemas/feed';
export type {
  LatestNotifications,
  MarkAllReadResult,
  MarkReadResult,
  Notification,
  UnreadCount,
} from './schemas/notifications';
export type {
  MyRating,
  RateProductResult,
  ShareProductResult,
  WishlistToggleResult,
} from './schemas/products';
export type {
  FollowResult,
  ProfileProduct,
  ProfileProductsPage,
  ProfileServicesPage,
} from './schemas/profile';
export type {
  Dashboard,
  DashboardUser,
  FeaturedBrand,
  FeaturedCategory,
  TrendingProduct,
} from './schemas/dashboard';
export type {
  AccountActionResult,
  ChangePasswordResult,
  DisableTwoFactorResult,
  RegenerateJwtResult,
  Session,
  SessionsList,
  TerminateSessionResult,
  TwoFactorSetup,
  VerifyTwoFactorResult,
} from './schemas/security';
export type {
  BrandCard,
  BrandData,
  BrandDetail,
  BrandListPageData,
  BrandProductsPageData,
  CatalogMutationResult,
  CatalogProductCard,
  CategoryCard,
  CategoryDetail,
  CategoryFormOptions,
  CategoryListPageData,
  CategoryProductsPageData,
  DealerProfile,
  FilterTab,
  OptionRef,
  ParentCategoryOption,
  ProductDetail,
  ProductEditDetail,
  RelatedProductCard,
  SortOption,
  SubcategoryCard,
  SubcategoryDetail,
  SubcategoryFormOptions,
  SubcategoryListPageData,
  SubcategoryProductsPageData,
} from './schemas/catalog';
