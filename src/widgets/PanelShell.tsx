// What every panel stands in: the wrapper its styles are scoped to, and its own reads. A panel is a
// small piece of someone else's page (Portal's home), so it never shows an error or an empty box: when
// it has nothing to show it shows nothing.
import { Component, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useHostLanguage, useLanguage, type T } from '../i18n';
import { asLinks, type VisitorLinks } from '../lib/host';
import type { PanelProps } from './types';

// One for all this app's panels on a page, so two panels that read the same thing read it once.
const panelQueryClient = new QueryClient();


export interface PanelTools {
  t: T;
  lang: string;
  /** The host's `links`, when it has one that works. */
  links: VisitorLinks | undefined;
}

/** A panel that breaks while drawing disappears; the page it sits in carries on. */
class Quiet extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

export const PanelShell = ({ props, children }: { props: PanelProps; children: (tools: PanelTools) => ReactNode }) => {
  const ready = useHostLanguage(props.lang);
  const { t, lang } = useLanguage();
  const links = asLinks(props.links);
  if (!ready) return null;
  return (
    <div className={['exhibit-view', 'ev-panel', props.className].filter(Boolean).join(' ')}>
      <QueryClientProvider client={panelQueryClient}>
        <Quiet>{children({ t, lang, links })}</Quiet>
      </QueryClientProvider>
    </div>
  );
};

/** The row a panel's tiles sit in: it scrolls sideways under a thumb, and never widens the page. */
export const PanelRow = ({ label, children }: { label?: string; children: ReactNode }) => (
  <ul aria-label={label} className="-m-1 flex list-none gap-2.5 overflow-x-auto p-1 [scrollbar-width:thin]">
    {children}
  </ul>
);
