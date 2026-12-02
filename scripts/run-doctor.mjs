// Run smartlinks-doctor against the built bundles IF the installed SDK ships it
// (>= 2.0.7). On older SDKs it skips cleanly so the build still passes — remove
// this guard once every app is on the doctor-capable SDK.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

let doctor;
try {
  // Resolvable via the SDK's exports map ("./package.json") on >= 2.0.7.
  const pkg = require.resolve('@proveanything/smartlinks/package.json');
  doctor = join(dirname(pkg), 'scripts', 'doctor.mjs');
} catch {
  /* SDK too old to expose package.json / doctor */
}

if (!doctor || !existsSync(doctor)) {
  console.log('⏭️  smartlinks-doctor unavailable (needs @proveanything/smartlinks >= 2.0.7) — skipping bundle contract check');
  process.exit(0);
}

const r = spawnSync(process.execPath, [doctor], { stdio: 'inherit' });
process.exit(r.status ?? 1);
