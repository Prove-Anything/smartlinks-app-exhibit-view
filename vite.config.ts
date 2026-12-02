import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { readFileSync } from "fs";

// The SDK's theme bootstrap, inlined at the top of <head> in index.html and admin.html: applies the
// host theme + viewer preferences before first paint (no flash). Read from the installed SDK so it
// always matches its version. Container/widget bundles don't need it — they inherit the host's root.
function smartlinksThemeBoot() {
  return {
    name: "smartlinks-theme-boot",
    transformIndexHtml() {
      const code = readFileSync(path.resolve(__dirname, "node_modules/@proveanything/smartlinks/dist/theme-boot.js"), "utf8");
      return [{ tag: "script", children: code, injectTo: "head-prepend" as const }];
    },
  };
}

// Forge says what a build is for (SMARTLINKS_BUILD): "debug" = Release to dev, readable unminified code;
// anything else = a build headed for beta / stable, minified. No source maps either way: releases never
// publish them (debug in Forge's preview, where the dev server has full source).
const debugBuild = process.env.SMARTLINKS_BUILD === 'debug';

// https://vitejs.dev/config/
export default defineConfig(() => ({
  base: './', // Relative paths for subfolder deployments
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    smartlinksThemeBoot(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    minify: debugBuild ? false : 'oxc',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        admin: path.resolve(__dirname, 'admin.html'),
      },
    },
  },
}));
