// What the host lets a page do: go somewhere by saying what the visitor wants, never which app.
//
// Portal hands apps drawn in place, and widgets, a `links` prop (portal-framework docs/visitor-links.md):
//   links.canOpen('where')                    is there a map?
//   links.open('where', { product })          find this
//   links.open('browse', { kind })            browse everything of a kind
//   links.open('item', { product })           open this thing (Portal answers this itself)
// The SDK doesn't type `links` yet, so it is typed here. A host with no `links` (an older Portal, a plain
// website) gets no button that depends on another piece being there.
import { createContext, useContext } from 'react';

export interface VisitorLinks {
  /** Can anything open this name? Ask before showing a button. */
  canOpen: (name: string) => boolean;
  /** Open it, about these things. False when nothing answers (and nothing happens). */
  open: (name: string, about?: Record<string, string | number | boolean | null | undefined>) => boolean;
}

export interface Host {
  links?: VisitorLinks;
  /** The host's ordinary navigation, for a host that has no `links`. */
  onNavigate?: (request: unknown) => void;
}

const HostContext = createContext<Host>({});
export const HostProvider = HostContext.Provider;
export const useHost = (): Host => useContext(HostContext);

/** A `links` prop that is really one: both calls there. Anything else is treated as none. */
export const asLinks = (v: unknown): VisitorLinks | undefined => {
  const l = v as Partial<VisitorLinks> | null | undefined;
  return l && typeof l.canOpen === 'function' && typeof l.open === 'function' ? (l as VisitorLinks) : undefined;
};

/** Ask, without ever throwing: a host that misbehaves means "no", not a broken page. */
export const canOpen = (links: VisitorLinks | undefined, name: string): boolean => {
  try {
    return !!links?.canOpen(name);
  } catch {
    return false;
  }
};
export const open = (links: VisitorLinks | undefined, name: string, about?: Parameters<VisitorLinks['open']>[1]): boolean => {
  try {
    return !!links?.open(name, about);
  } catch {
    return false;
  }
};
