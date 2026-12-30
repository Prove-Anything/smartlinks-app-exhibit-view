// The libraries the host provides as singletons, which every bundle MUST externalize (never bundle a
// second copy). The SDK is the source of truth: its list and window names are used as they are.
// Verify with `npm run doctor` (smartlinks-doctor) after building.
import { SHARED_DEPENDENCIES, SHARED_DEPENDENCY_SPECIFIERS } from '@proveanything/smartlinks';

/** rollup `external` list. */
export const SHARED_EXTERNAL = [...SHARED_DEPENDENCY_SPECIFIERS];
/** rollup UMD `output.globals` map (specifier → window global). */
export const SHARED_GLOBALS = Object.fromEntries(SHARED_DEPENDENCIES.map((d) => [d.specifier, d.globalName]));
