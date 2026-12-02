#!/usr/bin/env node
/**
 * Lockfile Sync Guard
 * Compares package.json dependencies against package-lock.json root entries.
 * Fails fast with actionable error if they're out of sync.
 */
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const root = resolve(import.meta.dirname, '..');
const pkgPath = resolve(root, 'package.json');
const lockPath = resolve(root, 'package-lock.json');

if (!existsSync(lockPath)) {
  console.error(
    '\x1b[31m✖ package-lock.json not found.\x1b[0m\n' +
    '  Run: npm install --package-lock-only --ignore-scripts'
  );
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));

const lockPackages = lock.packages?.['']?.dependencies ?? {};
const lockDevPackages = lock.packages?.['']?.devDependencies ?? {};
const allLockDeps = { ...lockPackages, ...lockDevPackages };

const allPkgDeps = {
  ...(pkg.dependencies ?? {}),
  ...(pkg.devDependencies ?? {}),
};

const mismatched = [];

for (const [name, range] of Object.entries(allPkgDeps)) {
  if (!(name in allLockDeps)) {
    mismatched.push({ name, pkgRange: range, lockRange: '(missing)' });
  } else if (allLockDeps[name] !== range) {
    mismatched.push({ name, pkgRange: range, lockRange: allLockDeps[name] });
  }
}

if (mismatched.length > 0) {
  console.error('\x1b[31m✖ package-lock.json is out of sync with package.json:\x1b[0m\n');
  for (const { name, pkgRange, lockRange } of mismatched) {
    console.error(`  ${name}`);
    console.error(`    package.json:      ${pkgRange}`);
    console.error(`    package-lock.json: ${lockRange}\n`);
  }
  console.error(
    '\x1b[33mFix: npm run lockfile:sync\x1b[0m\n' +
    '  or: npm install --package-lock-only --ignore-scripts'
  );
  process.exit(1);
}

console.log('\x1b[32m✔ package-lock.json is in sync with package.json\x1b[0m');
