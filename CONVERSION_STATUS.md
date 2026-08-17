# Django → React conversion status

Full, file-by-file audit of every template in `backend/templates/` (75
files) against what has actually been rebuilt in `frontend/src/features/`.
**Backend is untouched and read-only reference for this audit** — nothing
here implies a backend change; ⬜ items are frontend work still to do
against the existing Django views/templates.

Legend: ✅ **Done** — ported, routed, and wired against a documented API
contract · ⬜ **Not done** — real, view-backed template with no React
equivalent yet · ➖ **N/A** — orphaned template (no Python view or
`{% include %}` renders it — dead code, verified by repo-wide grep), a
dev/scratch file, an email template, or Django admin — out of scope for an
SPA port.

**Progress: 24 / 75 templates done (61 are in-scope pages; 14 are N/A) → 24/61 ≈ 39% of real pages ported.**

---

## `ponno` app — product catalog, discovery, home, legal (21 files)

| Template | Frontend route(s) | Status | Notes |
| --- | --- | --- | --- |
| `home.html` | `/home` | ✅ Done | `features/feed` |
| `about.html` | `/about/` | ✅ Done | `features/legal` |
| `privacy_policy.html` | `/privacy-policy/` | ✅ Done | `features/legal` |
| `terms_of_service.html` | `/terms-of-service/` | ✅ Done | `features/legal` |
| `brand_list.html` | `/brand/` | ✅ Done | `features/catalog/brands` |
| `brand_create.html` | `/brand/create/` | ✅ Done | `features/catalog/brands` |
| `brand_edit.html` | `/brand/:slug/edit/` | ✅ Done | `features/catalog/brands` |
| `brand_products.html` | `/brand/:slug/` | ✅ Done | `features/catalog/brands` |
| `category_list.html` | `/category/` | ✅ Done | `features/catalog/categories` |
| `category_create.html` | `/category/create/` | ✅ Done | `features/catalog/categories` |
| `category_edit.html` | `/category/:slug/edit/` | ✅ Done | `features/catalog/categories` |
| `category_products.html` | `/category/:slug/` | ✅ Done | `features/catalog/categories` |
| `subcategory_list.html` | `/subcategory/` | ✅ Done | `features/catalog/subcategories` |
| `sub_category_create.html` | `/sub_categories/create/` | ✅ Done | `features/catalog/subcategories` |
| `sub_category_edit.html` | `/sub_categories/:slug/edit/` | ✅ Done | `features/catalog/subcategories` |
| `subcategory_products.html` | `/subcategory/:slug/` | ✅ Done | `features/catalog/subcategories` |
| `product_detail.html` | `/product/:slug/` | ✅ Done | `features/catalog/products` |
| `product_upload.html` | `/product/upload/` | ✅ Done | `features/catalog/products` (minimal quick-create; rest filled in via edit) |
| `product_edit.html` | `/product/:slug/edit/` | ✅ Done | `features/catalog/products`, ~40-field form |
| `discovery_engine.html` | `/` | ⬜ Not done | The marketplace grid. `/` currently `<Navigate>`s to `/home` instead — no JSON API exists for this view yet, so there was nothing to wire a page against |
| `test.html` | — | ➖ N/A | No view renders it (grepped); dev scratch file |

## Root-level (2 files)

| Template | Frontend route | Status | Notes |
| --- | --- | --- | --- |
| `search.html` | (global search UI) | ✅ Done | `features/search` |
| `base.html` | *(shared chrome, not a route)* | ✅ Done | Navbar/drawer/design tokens ported into `components/layout` (`AppShell`) + `styles/` |

## `notify` app (1 file)

| Template | Frontend route | Status |
| --- | --- | --- |
| `notifications.html` → `/notifications/` | ✅ Done — `features/notifications` |

## `security` app (1 file)

| Template | Frontend route(s) | Status | Notes |
| --- | --- | --- | --- |
| `identity_settings.html` | `/engine/identity/settings/`, `/engine/security/password/change/`, `/engine/security/sessions/`, `/engine/security/2fa/setup/` | ✅ Done | `features/security`, one component (`IdentitySettingsPage`) with 4 route entry points, mirroring the template's anchor-linked sections |

## `customer` app — account/profile management (11 files)

| Template | Reserved route | Status | Notes |
| --- | --- | --- | --- |
| `dashboard.html` | `/customer/dashboard/` | ✅ Done | `features/dashboard` |
| `signin.html` | `/customer/signin/` | ⬜ Not done | Customer sign-in. Route reserved in `routes.ts` |
| `signup.html` | `/customer/signup/` | ⬜ Not done | Customer sign-up. Route reserved |
| `forgot_password.html` | `/customer/forgot-password/` | ⬜ Not done | |
| `profile.html` | `/customer/profile/` | ⬜ Not done | |
| `profile_edit.html` | `/customer/edit_profile/` | ⬜ Not done | |
| `profile_managers.html` | `/customer/profile_manager/` | ⬜ Not done | |
| `update_profile_photo.html` | *(action off profile)* | ⬜ Not done | No standalone route reserved yet — likely a modal/inline action on `profile.html`'s port |
| `update_cover_photo.html` | *(action off profile)* | ⬜ Not done | Same as above |
| `testdash.html` | — | ➖ N/A | No view renders it; dev scratch file |
| `testdash1.html` | — | ➖ N/A | No view renders it; dev scratch file |

## `auth` app — dealer/business identity sign-in (separate from `customer`) (2 files)

| Template | Reserved route | Status | Notes |
| --- | --- | --- | --- |
| `sign_in.html` | *(none yet — add to `routes.ts`)* | ⬜ Not done | Rendered by `engine/auth_views/signin.py`, a distinct auth flow from `customer/signin.html` |
| `sign_up.html` | *(none yet)* | ⬜ Not done | Rendered by `engine/auth_views/signup.py` |

## `business` app / `engine` (dealer + personal engine profiles) (9 files)

| Template | Reserved route | Status | Notes |
| --- | --- | --- | --- |
| `business_profile.html` | `/engine/business/profile/` | ⬜ Not done | |
| `business_profile_edit.html` | `/engine/edit_business_profile/` | ⬜ Not done | |
| `create_business_profile.html` | `/engine/create_business_profile/` | ⬜ Not done | |
| `engine.html` | `/engine/` | ⬜ Not done | Rendered by `engine/business_engine/personal_engine.py` |
| `personal_engine.html` | `/engine/personal/engine/` | ⬜ Not done | Rendered by `apps/ponno/views/home.py` |
| `engine_post.html` | — | ➖ N/A | Not referenced by any view or `{% include %}` (grepped repo-wide); dead template |
| `extra.html` | — | ➖ N/A | Same — unreferenced |
| `unified_product_card.html` | — | ➖ N/A | Same — unreferenced |
| `unified_service_post_card.html` | — | ➖ N/A | Same — unreferenced |

## `personal` app (4 files)

| Template | Reserved route | Status | Notes |
| --- | --- | --- | --- |
| `engine_profile.html` | `/engine/service/profile/` | ⬜ Not done | Rendered by `engine/profile_views/engine_profile.py` |
| `personal_profile.html` | `/engine/personal/profile/` | ⬜ Not done | Rendered by `engine/profile_views/personal_profile.py` |
| `public_profile.html` | `/customer/profile_view/:username/` | ⬜ Not done | Rendered by `apps/customer/views/public_profile.py`; route already reserved as `routes.publicProfile` |
| `identity_profile1.html` | — | ➖ N/A | Not referenced by any view; dev scratch file |

## `kobutor` app — password reset / OTP (4 files)

| Template | Reserved route | Status | Notes |
| --- | --- | --- | --- |
| `otp/verify_forget_password_otp.html` | *(none yet)* | ⬜ Not done | |
| `reset_password.html` | *(none yet)* | ⬜ Not done | |
| `emails/forgot_password_otp.html` | — | ➖ N/A | Email template, not a page |
| `emails/welcome_email.html` | — | ➖ N/A | Email template, not a page |

## `extra` (1 file)

| Template | Status | Notes |
| --- | --- | --- |
| `profile1.html` | ➖ N/A | Not referenced by any view; dev scratch file |

## `tomal` module — separate clinic/lab system (16 files)

Entirely separate product from the `pielam`/`ponno` marketplace — its own
nav, its own domain (patients, appointments, billing, doctors, inventory,
lab tests). Not started; treated as a future, independent port rather than
part of this SPA.

| Template | Status |
| --- | --- |
| `home.html` | ⬜ Not done |
| `dashboard.html` | ⬜ Not done |
| `appointments.html` | ⬜ Not done |
| `patients.html` | ⬜ Not done |
| `doctors.html` | ⬜ Not done |
| `billing.html` | ⬜ Not done |
| `inventory.html` | ⬜ Not done |
| `analytics.html` | ⬜ Not done |
| `reports.html` | ⬜ Not done |
| `samplecollection.html` | ⬜ Not done |
| `testandpackages.html` | ⬜ Not done |
| `notification.html` | ⬜ Not done |
| `search.html` | ⬜ Not done |
| `settings.html` | ⬜ Not done |
| `stuff.html` | ⬜ Not done |
| `profile.html` | ⬜ Not done |

## `admin` app — Django admin (3 files)

| Template | Status | Notes |
| --- | --- | --- |
| `change_list.html` | ➖ N/A | Django admin theming, not part of an SPA port |
| `megamind/discoveryvisitlog/change_list.html` | ➖ N/A | Same |
| `user_statistics.html` | ➖ N/A | Same |

---

## Maintenance

When a ⬜ row gets ported: flip it to ✅, fill in the frontend route/feature
folder, and update the progress line at the top of this file. This file is
the single source of truth for "what's left" — check it before starting new
catalog/profile/auth work so effort isn't duplicated.
