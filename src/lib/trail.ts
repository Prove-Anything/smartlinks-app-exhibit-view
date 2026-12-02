// Where the visitor came from, when they opened an exhibit from another exhibit's list: enough to offer
// "Back to East view" on the page they land on.
//
// The host opens the listed exhibit (it is asked by name), and this app is mounted afresh for it, so the
// step is kept in the tab's own storage: it lasts for the visit and goes with the tab. Nothing is sent
// anywhere, and nothing about the visitor is kept: two product ids and a name.
const KEY = 'exhibit-view:came-from';
/** A step older than this is forgotten: the visitor has moved on. */
const KEEP_MS = 30 * 60_000;
const MOST = 20;

interface Step {
  from: string;
  name: string;
  at: number;
}
type Steps = Record<string, Step>;

// For a browser that refuses storage (private modes, some embedded frames).
let memory: Steps = {};

const read = (): Steps => {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    const steps = raw ? (JSON.parse(raw) as unknown) : null;
    if (steps && typeof steps === 'object' && !Array.isArray(steps)) return steps as Steps;
  } catch {
    /* no storage: the memory copy below */
  }
  return memory;
};

const write = (steps: Steps) => {
  memory = steps;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(steps));
  } catch {
    /* no storage: kept in memory for as long as this page lives */
  }
};

const id = (collectionId: string, productId: string) => `${collectionId}:${productId}`;

/** The visitor is about to open `to` from `from`'s list. */
export const rememberCameFrom = (collectionId: string, to: string, from: { id: string; name: string }) => {
  if (typeof window === 'undefined' || !collectionId || !to || !from.id || to === from.id) return;
  const now = Date.now();
  const steps: Steps = {};
  for (const [key, step] of Object.entries(read())) if (step && now - step.at < KEEP_MS) steps[key] = step;
  // Going from A to B makes A the way back from B. If A had itself been reached from B (two exhibits that
  // list each other), that older step is dropped, so the two pages don't each offer the other for ever.
  // How the visitor got to A from anywhere else is kept: a walk, its viewpoint, what you see from it.
  if (steps[id(collectionId, from.id)]?.from === to) delete steps[id(collectionId, from.id)];
  steps[id(collectionId, to)] = { from: from.id, name: from.name, at: now };
  const kept = Object.entries(steps).sort((a, b) => b[1].at - a[1].at).slice(0, MOST);
  write(Object.fromEntries(kept));
};

/** The exhibit whose list brought the visitor to `to`, if that is how they got here a little while ago. */
export const cameFrom = (collectionId: string | undefined, to: string | undefined): { id: string; name: string } | undefined => {
  if (typeof window === 'undefined' || !collectionId || !to) return undefined;
  const step = read()[id(collectionId, to)];
  if (!step || typeof step.from !== 'string' || !step.from || Date.now() - step.at >= KEEP_MS) return undefined;
  return { id: step.from, name: typeof step.name === 'string' ? step.name : '' };
};

/** The visitor went back: that step is used up. */
export const forgetCameFrom = (collectionId: string, to: string) => {
  if (typeof window === 'undefined') return;
  const steps = { ...read() };
  delete steps[id(collectionId, to)];
  write(steps);
};
