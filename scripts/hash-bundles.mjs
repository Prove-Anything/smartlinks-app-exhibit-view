#!/usr/bin/env node
// =============================================================================
// POST-BUILD: Content-Hash Widget & Container Bundles
// =============================================================================
// Renames widget/container bundles with content hashes for CDN cache-busting,
// then patches dist/app.manifest.json with the hashed filenames.
//
// Usage: node scripts/hash-bundles.mjs
// Run as the final step of the build pipeline.
//
// Zero dependencies — uses only Node built-ins.
// =============================================================================

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const DIST = 'dist';
const MANIFEST_PATH = join(DIST, 'app.manifest.json');

// Bundle files to hash (original name → manifest location)
const BUNDLE_FILES = [
  // Widgets
  'widgets.umd.js',
  'widgets.esm.js',
  'widgets.css',
  // Containers
  'containers.umd.js',
  'containers.esm.js',
  'containers.css',
  // Mobile Admin
  'mobile-admin.umd.js',
  'mobile-admin.esm.js',
  'mobile-admin.css',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function contentHash(filePath) {
  const content = readFileSync(filePath);
  return createHash('md5').update(content).digest('hex').slice(0, 8);
}

function isStub(filePath) {
  // Stub files are tiny (< 1KB) and contain "stub" or "enabled: false"
  const content = readFileSync(filePath, 'utf-8');
  return content.length < 1024 && (content.includes('stub') || content.includes('enabled:!1') || content.includes('enabled: false'));
}

function hashedName(originalName, hash) {
  // widgets.umd.js → widgets-a3b4c5d6.umd.js
  // widgets.css → widgets-a3b4c5d6.css
  const parts = originalName.split('.');
  if (parts.length >= 3) {
    // e.g., ['widgets', 'umd', 'js'] → widgets-{hash}.umd.js
    return `${parts[0]}-${hash}.${parts.slice(1).join('.')}`;
  }
  // e.g., ['widgets', 'css'] → widgets-{hash}.css
  return `${parts[0]}-${hash}.${parts.slice(1).join('.')}`;
}

// ---------------------------------------------------------------------------
// Keep the manifest truthful: drop references to bundle files that were NOT
// built (e.g. containers disabled → only containers.stub.js exists). The
// platform refuses to register a release whose manifest points at missing
// files, and a portal that followed such a reference would 404.
// ---------------------------------------------------------------------------
function pruneMissingBundles() {
  if (!existsSync(MANIFEST_PATH)) return;
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf-8'));
  const present = (f) => typeof f === 'string' && f && existsSync(join(DIST, f.replace(/^\/+/, '')));
  let changed = false;
  for (const section of ['widgets', 'containers', 'mobileAdmin', 'executor']) {
    const files = manifest[section]?.files;
    if (!files) continue;
    for (const fmt of ['umd', 'esm']) {
      if (files.js?.[fmt] && !present(files.js[fmt])) {
        console.log(`  ✂️  ${section}.files.js.${fmt}: ${files.js[fmt]} not built — removed from manifest`);
        files.js[fmt] = null; changed = true;
      }
    }
    if (files.css && !present(files.css)) {
      console.log(`  ✂️  ${section}.files.css: ${files.css} not built — removed from manifest`);
      files.css = null; changed = true;
    }
    if (!files.js?.umd && !files.js?.esm) {
      console.log(`  ✂️  ${section}: no bundle built — section removed from manifest`);
      manifest[section] = null; changed = true;
    }
  }
  if (changed) {
    writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`  📄 Pruned unbuilt bundles from ${MANIFEST_PATH}`);
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

console.log('\n📦 Hash-bundles: Adding content hashes to widget/container bundles...\n');

const renames = new Map(); // old name → new name

// Step 1: Hash and rename each bundle file
for (const file of BUNDLE_FILES) {
  const filePath = join(DIST, file);

  if (!existsSync(filePath)) {
    continue; // File not produced (build skipped or no CSS output)
  }

  if (isStub(filePath)) {
    console.log(`  ⏭️  ${file} (stub — skipped)`);
    continue;
  }

  const hash = contentHash(filePath);
  const newName = hashedName(file, hash);
  const newPath = join(DIST, newName);

  renameSync(filePath, newPath);
  renames.set(file, newName);
  console.log(`  ✅ ${file} → ${newName}`);
}

if (renames.size === 0) {
  console.log('  ℹ️  No bundle files to hash (widgets/containers not built or all stubs)');
}

// Always stamp an overall build hash into the manifest — build.hash lets the
// SmartLinks refresh-dev trigger know exactly which build is live, so it can
// wait for propagation before pulling (SDK 2.0.5 docs/deploying-apps.md).
if (existsSync(MANIFEST_PATH)) {
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf-8'));
  const allHashes = [...renames.values()].sort().join('|');
  const buildHash = createHash('md5').update(allHashes || 'no-bundles').digest('hex').slice(0, 8);
  manifest.build = { hash: buildHash, at: new Date().toISOString() };
  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`  🔖 Stamped build.hash=${buildHash} into ${MANIFEST_PATH}`);
}

if (renames.size === 0) {
  console.log('\n✅ Hash-bundles: Done (no changes)\n');
  pruneMissingBundles();
  process.exit(0);
}

// Step 2: Patch dist/app.manifest.json
if (existsSync(MANIFEST_PATH)) {
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf-8'));
  let patched = false;

  // Patch widgets.files
  if (manifest.widgets?.files) {
    const wf = manifest.widgets.files;
    if (wf.js?.umd && renames.has(wf.js.umd)) { wf.js.umd = renames.get(wf.js.umd); patched = true; }
    if (wf.js?.esm && renames.has(wf.js.esm)) { wf.js.esm = renames.get(wf.js.esm); patched = true; }
    if (wf.css && renames.has(wf.css)) { wf.css = renames.get(wf.css); patched = true; }
  }

  // Patch containers.files
  if (manifest.containers?.files) {
    const cf = manifest.containers.files;
    if (cf.js?.umd && renames.has(cf.js.umd)) { cf.js.umd = renames.get(cf.js.umd); patched = true; }
    if (cf.js?.esm && renames.has(cf.js.esm)) { cf.js.esm = renames.get(cf.js.esm); patched = true; }
    if (cf.css && renames.has(cf.css)) { cf.css = renames.get(cf.css); patched = true; }
  }

  // Patch mobileAdmin.files
  if (manifest.mobileAdmin?.files) {
    const mf = manifest.mobileAdmin.files;
    if (mf.js?.umd && renames.has(mf.js.umd)) { mf.js.umd = renames.get(mf.js.umd); patched = true; }
    if (mf.js?.esm && renames.has(mf.js.esm)) { mf.js.esm = renames.get(mf.js.esm); patched = true; }
    if (mf.css && renames.has(mf.css)) { mf.css = renames.get(mf.css); patched = true; }
  }

  if (patched) {
    writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`\n  📄 Patched ${MANIFEST_PATH}`);
  }
} else {
  console.log(`\n  ⚠️  ${MANIFEST_PATH} not found — skipping manifest patch`);
}

pruneMissingBundles();

console.log('\n✅ Hash-bundles: Done\n');
