// What every panel stands in: the wrapper its styles are scoped to, and its own reads. A panel is a
// small piece of someone else's page (Portal's home), so it never shows an error or an empty box: when
// it has nothing to show it shows nothing.
import { Component, useMemo, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTranslator, type TranslationKey } from '../i18n';
import { asLinks, type VisitorLinks } from '../lib/host';
import type { PanelProps } from './types';

// One for all this app's panels on a page, so two panels that read the same thing read it once.
const panelQueryClient = new QueryClient();

const LANGUAGES = ['en', 'fr', 'de'];

export interface PanelTools {
  t: (key: TranslationKey, params?: Record<string, string>) => string;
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
  const short = (props.lang ?? '').toLowerCase().split('-')[0];
  const lang = LANGUAGES.includes(short) ? short : 'en';
  const t = useMemo(() => createTranslator(lang), [lang]);
  const links = asLinks(props.links);
  return (
    <div className={['exhibit-view', props.className].filter(Boolean).join(' ')}>
      <QueryClientProvider client={panelQueryClient}>
        <Quiet>{children({ t, lang, links })}</Quiet>
      </QueryClientProvider>
    </div>
  );
};

/** The row a panel's tiles sit in: it scrolls sideways under a thumb, and never widens the page. */
export const PanelRow = ({ label, children }: { label?: string; children: ReactNode }) => (
  <ul aria-label={label} className="m-0 flex list-none gap-2.5 overflow-x-auto p-0 pb-3 [scrollbar-width:thin]">
    {children}
  </ul>
);
