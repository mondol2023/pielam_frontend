import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
/**
 * The Django backend authenticates with a **session cookie plus a CSRF
 * double-submit token**. Neither survives a cross-origin XHR unless the server
 * opts in with `CORS_ALLOW_CREDENTIALS` + an explicit origin allowlist +
 * `CSRF_TRUSTED_ORIGINS` — none of which the backend currently sets.
 *
 * Rather than ask the backend to relax its origin policy for local dev, we make
 * the browser believe the API is same-origin by proxying it through Vite. That
 * keeps `SameSite=Lax` cookies working, keeps CSRF verification intact, and
 * means the production deployment (reverse proxy in front of both) behaves
 * identically to dev. No credentials ever need to live in JS-readable storage.
 */
const PROXIED_BACKEND_PREFIXES = [
    '/api', // DRF: connected services
    '/engine', // engine feed + business/identity pages
    '/customer', // auth, profile, dashboard JSON
    '/notifications', // notification polling + mutations
    '/ajax', // product typeahead search
    '/wishlist',
    '/rate',
    '/share',
    '/sub-categories',
    '/media', // uploaded images referenced by API payloads
    '/static', // default avatars/placeholders referenced by API payloads
];
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const target = env.VITE_BACKEND_ORIGIN ?? 'http://127.0.0.1:8000';
    const proxy = Object.fromEntries(PROXIED_BACKEND_PREFIXES.map((prefix) => [
        prefix,
        {
            target,
            changeOrigin: false, // preserve Host so Django's CSRF referer check passes
            secure: false,
            xfwd: true,
        },
    ]));
    return {
        plugins: [react(), tailwindcss()],
        resolve: {
            alias: {
                '@': fileURLToPath(new URL('./src', import.meta.url)),
            },
        },
        server: {
            port: 5173,
            strictPort: true,
            proxy,
        },
        preview: {
            port: 4173,
            strictPort: true,
            proxy,
        },
        build: {
            target: 'es2022',
            sourcemap: mode !== 'production',
            rollupOptions: {
                output: {
                    // Split the two heaviest, rarely-changing dependency groups so a code
                    // change in app source doesn't invalidate their long-lived cache entry.
                    manualChunks: {
                        react: ['react', 'react-dom', 'react-router-dom'],
                        query: ['@tanstack/react-query'],
                    },
                },
            },
        },
    };
});
