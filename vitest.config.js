import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
/**
 * Kept separate from `vite.config.ts` on purpose: the dev server's job (proxy
 * the Django backend, bundle for the browser) and the test runner's job have
 * different concerns, and merging them means every `vite build` drags the test
 * toolchain's types along with it.
 *
 * No React plugin here. Its only contributions — Fast Refresh and the automatic
 * JSX runtime — are respectively meaningless under a test runner and already
 * handled by esbuild reading `jsx: "react-jsx"` from tsconfig. Including it also
 * forces two copies of Vite's types into the same file, which does not typecheck.
 */
export default defineConfig({
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: ['./src/test/setup.ts'],
        css: false,
        include: ['src/**/*.{test,spec}.{ts,tsx}'],
    },
});
