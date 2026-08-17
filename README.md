# pielam-frontend

A React/TypeScript single-page app that is progressively replacing the
server-rendered Django templates in [`backend/templates`](../backend/templates)
— page by page, behind the same reverse proxy, without changing a single URL.

## Why it's built this way

The Django app (`backend/`) still owns most of the product: auth, sessions,
CSRF, and the majority of pages. Rather than a big-bang rewrite, this frontend
is grown alongside it:

- **Routes mirror Django's, one for one.** [`src/app/routes.ts`](src/app/routes.ts)
  is a single registry of every path the app can navigate to, matching each
  app's `web_urls.py`. A page this SPA hasn't ported yet is simply absent from
  [`src/app/router.tsx`](src/app/router.tsx) — there is no catch-all route, so
  the request falls through to Django instead of becoming a client 404.
- **Same-origin via proxy, not CORS.** Django authenticates with a session
  cookie + CSRF double-submit token, neither of which survives a cross-origin
  request without relaxing the backend's origin policy. Vite proxies API
  traffic to Django instead (see `vite.config.ts`), so the browser sees one
  origin in dev and in production alike, behind a reverse proxy in front of
  both apps.
- **Every port is a deliberate rewrite, not a lift.** Feature modules under
  `src/features/*` link back to the template they replaced and call out what
  changed and why (see file-header comments) — this isn't a transpile of the
  old Django/jQuery code, it's a redesign against the same JSON contracts.

## Conversion status

Ported and routed today: the activity feed (`home.html`), global search
(`search.html`), notifications, the customer dashboard, identity/security
settings (password, 2FA, sessions, account actions), the legal pages (about,
privacy policy, terms of service), and the product catalog CRUD — brand,
category, and subcategory list/create/edit/storefront pages, plus product
create (quick upload), edit, and detail — all under `features/catalog/` —
plus the shared chrome (`base.html`'s navbar/drawer/design tokens).

The catalog pages render and are fully wired against a documented JSON
contract (`api/schemas/catalog.ts`), but every route there still serves a
Django template server-side today — no `JsonResponse` branch exists yet on
the backend for these views, so their data calls fail gracefully
(`ErrorState`, with a retry) until that ships. The UI needs no changes on
this side once it does.

Not yet ported: the discovery/marketplace grid (`/` currently redirects to
`/home` — it has no JSON API yet), customer sign-in/sign-up, business/personal
profile pages, the Django admin, and the separate `tomal` (clinic) module.
`routes.ts` already reserves paths for most of these so links resolve
correctly either way while they wait on a backend endpoint or a port.

See [`CONVERSION_STATUS.md`](CONVERSION_STATUS.md) for the full,
file-by-file audit of all 75 backend templates — what's ported, what's
left, and what's dead/out-of-scope code.

## Prerequisites

- Node.js `>= 20.19` (see `engines` in `package.json`)
- The Django backend (`backend/`) running locally — by default at
  `http://127.0.0.1:8000`

## Getting started

```bash
npm install
cp .env.example .env   # adjust if your backend runs somewhere other than :8000
npm run dev             # http://localhost:5173
```

The dev server proxies `/api`, `/engine`, `/customer`, `/notifications`,
`/ajax`, `/wishlist`, `/rate`, `/share`, `/sub-categories`, `/media`, and
`/static` straight through to `VITE_BACKEND_ORIGIN`, so the Django backend
must be running for any data-backed page to work.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with backend proxy, port `5173` |
| `npm run build` | Type-check (`tsc -b`) then production-build to `dist/` |
| `npm run preview` | Serve the production build locally, port `4173` |
| `npm run typecheck` | Full TypeScript check, ignoring incremental cache |
| `npm run lint` | ESLint over the whole project |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |

## Environment variables

Configured via `.env` (see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_BACKEND_ORIGIN` | `http://127.0.0.1:8000` | Origin of the running Django backend that Vite proxies to |
| `VITE_API_BASE_PATH` | *(empty)* | Path prefix for API calls; only needed if the API is served from a non-root path in production |
| `VITE_NOTIFICATION_POLL_MS` | `60000` | Notification polling interval in ms; `0` disables polling |

## Project structure

```
src/
  app/            Router, route registry, and the App shell entry point
  api/            HTTP client, endpoint map, zod schemas and typed clients per domain
  components/     Cross-feature UI: layout chrome, icons, brand assets, toasts
  features/       One folder per ported page/feature (dashboard, feed, notifications,
                   security, search, legal, social, catalog) — component + hook + styles
                   per feature; catalog further splits into brands/categories/
                   subcategories/products sub-features sharing one form-field kit
  hooks/          Reusable browser/DOM hooks (focus trap, scroll lock, media query, ...)
  lib/            Framework-agnostic building blocks: http client internals, motion
                   tokens/variants, formatting, small data structures, security helpers
  styles/         Global CSS and design tokens ported from base.html
  test/           Vitest setup
```

Path alias `@` resolves to `src/` (see `vite.config.ts` / `tsconfig.app.json`).

### Conventions worth knowing before you touch this code

- **Never hardcode a route.** Import a builder from `routes.ts`; parameterised
  routes expose a `build()` function that URL-encodes its arguments so a slug
  can't break out of its segment.
- **API access goes through `src/api`.** Each domain has a zod schema
  (`api/schemas/*`) validating what the backend actually returns, and a typed
  client (`api/clients/*`) built on the shared `httpClient`. Don't call
  `fetch` directly from a feature component.
- **OAuth and Django admin are real navigations, not routes.** See
  `serverRoutes` in `routes.ts` — `allauth`'s Google login flow sets state
  cookies and must not be intercepted by the client router.
- Feature and lib files frequently document *what the Django template did*
  and *why the React version differs* — read those comments before assuming
  behavior should match the old template exactly; several are intentional
  fixes to bugs in the original.

## Testing

Unit tests run under Vitest + Testing Library + jsdom (`npm run test`).
Co-located `*.test.ts` files currently cover the `lib/http` and `lib/ds`
modules; extend this pattern for new logic-heavy modules rather than
introducing a second test runner.
