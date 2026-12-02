// =============================================================================
// VITE CONFIG - THE EMBEDDED VISITOR PAGE (containers bundle)
// =============================================================================
// Builds the visitor's page as a component a host (the Portal, the Hub, a website) mounts in its own page.
//
// Usage: vite build --config vite.config.container.ts
// Output: dist/containers.umd.js + dist/containers.esm.js + dist/containers.css
//
// The stylesheet is Tailwind scoped to the wrapper class PublicContainer renders (.exhibit-view), with
// cascade layers unwrapped, so it styles this page and nothing of the host's (scripts/scope-css.mjs).
// =============================================================================

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import tailwindcss from '@tailwindcss/postcss';
// @ts-expect-error - .mjs helper, no types
import { readAppId, umdGlobalName } from './scripts/app-id.mjs';
// @ts-expect-error - .mjs helper, no types
import { SHARED_EXTERNAL, SHARED_GLOBALS } from './scripts/shared-deps.mjs';
// @ts-expect-error - .mjs helper, no types
import scopeCss from './scripts/scope-css.mjs';

// Forge says what a build is for (SMARTLINKS_BUILD): "debug" = Release to dev, readable unminified code;
// anything else = a build headed for beta / stable, minified. No source maps either way.
const debugBuild = process.env.SMARTLINKS_BUILD === 'debug';

const appId = readAppId();
const umdName = umdGlobalName('Containers', appId);
console.log(`📦 Container UMD global: window.${umdName}`);

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: { plugins: [tailwindcss(), scopeCss('.exhibit-view')] },
  },
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/containers/index.ts'),
      name: umdName,
      formats: ['umd', 'es'],
      // Emit the canonical `containers.esm.js` (not `.es.js`) for the ESM entry.
      fileName: (format) => `containers.${format === 'es' ? 'esm' : format}.js`,
    },
    rollupOptions: {
      // Externalize exactly the shared-dependency contract (scripts/shared-deps.mjs).
      external: SHARED_EXTERNAL,
      output: {
        preserveModules: false,
        assetFileNames: 'containers.[ext]',
        globals: SHARED_GLOBALS,
      },
    },
    outDir: 'dist',
    sourcemap: false,
    minify: debugBuild ? false : 'oxc',
    emptyOutDir: false,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    // The app id, for window.__SMARTLINKS__ self-registration.
    __SMARTLINKS_APP_ID__: JSON.stringify(appId),
  },
});
