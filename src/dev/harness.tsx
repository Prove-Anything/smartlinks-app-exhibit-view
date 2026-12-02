// =============================================================================
// A pretend Portal, for checking the embedded screens and the panels locally (harness.html, dev server
// only: never built or shipped).
//
// It does what Portal does, as far as this app can tell the difference:
//   - mounts PublicContainer inside a router that starts at the deep link's path, with what was asked
//     about in the query and again as props;
//   - shows the panels on a "home page" with the standard widget props;
//   - hands both a `links` prop, and opens what they ask for by name.
//
// The switch at the top chooses the host being pretended:
//   an older host        no `links` prop at all
//   browsing only        `links`, and this app answers browse and place (no map installed)
//   with a map           the same, plus a pretend map that answers "where"
//
// "What a guide is told" asks the screen what it shows, the way Portal's voice and text guide does (the
// SDK's `ai.content.request`, with the short wait Portal gives a component in its own page), and prints
// the answer under the screen.
//
// Everything asked of the host is listed at the bottom. This is a developer's tool: ids are shown here.
// =============================================================================
import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import * as SL from '@proveanything/smartlinks';
import '@proveanything/smartlinks/baseline.css';
import '../index.css';
import { initializeAPI } from '../utils/smartlinks/initialization';
import { PublicContainer } from '../containers/PublicContainer';
import { ExploreByKind } from '../widgets/ExploreByKind';
import { ExhibitsOnShow } from '../widgets/ExhibitsOnShow';
import type { VisitorLinks } from '../lib/host';
import { DEFAULT_APP_ID } from '../lib/display';

initializeAPI();

type Mode = 'none' | 'browse' | 'map' | 'camera';
type Screen =
  | { at: 'home' }
  | { at: 'app'; path: string; params: Record<string, string>; productId?: string }
  | { at: 'map'; about: Record<string, string> }
  | { at: 'camera'; about: Record<string, string> };

const ANSWERED: Record<Mode, string[]> = {
  none: [],
  browse: ['item', 'browse', 'place'],
  map: ['item', 'browse', 'place', 'where'],
  camera: ['item', 'browse', 'place', 'where', 'camera'],
};

const query = new URLSearchParams(window.location.search);
const COLLECTION = query.get('collectionId') || 'demo-museum';
const APP_ID = DEFAULT_APP_ID;
const LANG = query.get('lang') || undefined;

const strings = (about: Record<string, unknown> | undefined): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(about ?? {})) if (v !== undefined && v !== null && v !== '') out[k] = String(v);
  return out;
};

const Harness = () => {
  const [mode, setMode] = useState<Mode>((query.get('links') as Mode) || 'map');
  const [screen, setScreen] = useState<Screen>(() => {
    const open = query.get('open');
    if (open === 'explore') return { at: 'app', path: '/explore', params: strings({ kind: query.get('kind'), place: query.get('place'), link: query.get('link') }) };
    if (open === 'exhibit') return { at: 'app', path: '/', params: {}, productId: query.get('productId') || 'starry-night' };
    if (open === 'collection') return { at: 'app', path: '/', params: {} };
    return { at: 'home' };
  });
  const [log, setLog] = useState<string[]>([]);
  const note = (line: string) => setLog((l) => [...l, line]);

  // What the screen tells a guide. Null: it said nothing, and Portal would go by the page's visible text.
  const [told, setTold] = useState<{ title?: string | null; content?: string | null } | null | undefined>(undefined);
  const askGuide = async () => {
    const answer = await SL.ai.content.request({ timeoutMs: 600 }).catch(() => null);
    setTold(answer ?? null);
  };

  const links = useMemo<VisitorLinks | undefined>(() => {
    if (mode === 'none') return undefined;
    const answered = ANSWERED[mode];
    return {
      canOpen: (name) => answered.includes(name),
      open: (name, about) => {
        const params = strings(about);
        if (!answered.includes(name)) {
          note(`links.open('${name}', ${JSON.stringify(params)})  →  false (nothing answers)`);
          return false;
        }
        note(`links.open('${name}', ${JSON.stringify(params)})  →  true`);
        // Portal opens a product itself; browse and place go to this app's Explore deep link; where goes to the map.
        if (name === 'item') setScreen({ at: 'app', path: '/', params: {}, productId: params.product });
        else if (name === 'where') setScreen({ at: 'map', about: params });
        else if (name === 'camera') setScreen({ at: 'camera', about: params });
        else setScreen({ at: 'app', path: '/explore', params: { ...params, link: name } });
        return true;
      },
    };
  }, [mode]);

  // A host's ordinary navigation. An older host knows nothing of `link`.
  const onNavigate = (request: unknown) => {
    note(`onNavigate(${JSON.stringify(request)})`);
    const productId = (request as { productId?: unknown } | null)?.productId;
    if (typeof productId === 'string' && productId) setScreen({ at: 'app', path: '/', params: {}, productId });
  };

  const button = (on: boolean) =>
    `rounded-md border px-2.5 py-1 text-xs ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground'}`;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-border bg-muted px-3 py-2 text-xs" data-harness="bar">
        <strong>Pretend host</strong>
        <span className="text-muted-foreground">links:</span>
        {(
          [
            ['none', 'an older host (none)'],
            ['browse', 'browsing only'],
            ['map', 'with a map'],
            ['camera', 'with a map and a camera view'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className={button(mode === id)} onClick={() => setMode(id)} data-harness-mode={id}>
            {label}
          </button>
        ))}
        <span className="mx-1 text-muted-foreground">|</span>
        <button type="button" className={button(screen.at === 'home')} onClick={() => setScreen({ at: 'home' })} data-harness-go="home">
          Home page
        </button>
        <button type="button" className={button(false)} onClick={() => setScreen({ at: 'app', path: '/', params: {}, productId: 'starry-night' })} data-harness-go="exhibit">
          An exhibit
        </button>
        <button type="button" className={button(false)} onClick={() => setScreen({ at: 'app', path: '/', params: {}, productId: 'rex' })} data-harness-go="off-show">
          One not on show
        </button>
        <button type="button" className={button(false)} onClick={() => setScreen({ at: 'app', path: '/', params: {}, productId: 'view-east' })} data-harness-go="viewpoint">
          A viewpoint
        </button>
        <button type="button" className={button(false)} onClick={() => setScreen({ at: 'app', path: '/explore', params: {} })} data-harness-go="explore">
          Explore
        </button>
        <span className="mx-1 text-muted-foreground">|</span>
        <button type="button" className={button(false)} onClick={() => void askGuide()} data-harness-go="guide">
          What a guide is told
        </button>
      </header>

      <main data-harness="screen">
        {screen.at === 'home' && (
          <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-5">
            <h1 className="text-2xl font-semibold">Harbour Museum</h1>
            <section data-harness-panel="kinds">
              <h2 className="mb-2 text-sm font-semibold">Explore by kind</h2>
              <ExploreByKind collectionId={COLLECTION} appId={APP_ID} links={links} onNavigate={onNavigate} size="standard" lang={LANG} />
            </section>
            <section data-harness-panel="kinds-compact">
              <h2 className="mb-2 text-sm font-semibold">Explore by kind (compact)</h2>
              <ExploreByKind collectionId={COLLECTION} appId={APP_ID} links={links} onNavigate={onNavigate} size="compact" lang={LANG} />
            </section>
            <section data-harness-panel="on-show">
              <h2 className="mb-2 text-sm font-semibold">On show</h2>
              <ExhibitsOnShow collectionId={COLLECTION} appId={APP_ID} links={links} onNavigate={onNavigate} size="standard" lang={LANG} />
            </section>
            <section data-harness-panel="on-show-kind">
              <h2 className="mb-2 text-sm font-semibold">Fossils (compact, one kind)</h2>
              <ExhibitsOnShow collectionId={COLLECTION} appId={APP_ID} links={links} onNavigate={onNavigate} size="compact" kind="specimen" lang={LANG} />
            </section>
            <section data-harness-panel="on-show-empty">
              <h2 className="mb-2 text-sm font-semibold">Instruments (a kind with nothing: the panel shows nothing)</h2>
              <ExhibitsOnShow collectionId={COLLECTION} appId={APP_ID} links={links} onNavigate={onNavigate} kind="instrument" lang={LANG} />
            </section>
          </div>
        )}

        {screen.at === 'app' && (
          // As Portal does: the app sits in a router that starts at the deep link, and gets the same things as props.
          <MemoryRouter key={JSON.stringify(screen)} initialEntries={[`${screen.path}?${new URLSearchParams(screen.params).toString()}`]}>
            <PublicContainer collectionId={COLLECTION} appId={APP_ID} productId={screen.productId} links={links} onNavigate={onNavigate} lang={LANG} {...screen.params} />
          </MemoryRouter>
        )}

        {screen.at === 'map' && (
          <div className="mx-auto max-w-md px-4 py-10 text-center" data-harness="map">
            <h1 className="text-xl font-semibold">Pretend map</h1>
            <p className="mt-2 text-sm text-muted-foreground">Another piece answered “where”. It was asked about:</p>
            <pre className="mt-3 rounded-md bg-muted p-3 text-left text-xs">{JSON.stringify(screen.about, null, 2)}</pre>
          </div>
        )}
        {screen.at === 'camera' && (
          <div className="mx-auto max-w-md px-4 py-10 text-center" data-harness="camera">
            <h1 className="text-xl font-semibold">Pretend camera view</h1>
            <p className="mt-2 text-sm text-muted-foreground">Another piece answered “camera”. It was asked about:</p>
            <pre className="mt-3 rounded-md bg-muted p-3 text-left text-xs">{JSON.stringify(screen.about, null, 2)}</pre>
          </div>
        )}
      </main>

      {told !== undefined && (
        <aside className="border-t border-border bg-muted px-3 py-2 text-xs" data-harness="guide">
          <strong>What a guide is told</strong>
          {told === null ? (
            <p className="text-muted-foreground" data-harness="guide-nothing">Nothing: the host would go by the page's visible text.</p>
          ) : (
            <>
              <p className="mt-1">
                Title: <span data-harness="guide-title">{told.title ?? ''}</span> · <span data-harness="guide-length">{(told.content ?? '').length}</span> characters
              </p>
              <pre className="mt-1 whitespace-pre-wrap rounded-md bg-background p-3 font-mono" data-harness="guide-content">{told.content ?? ''}</pre>
            </>
          )}
        </aside>
      )}

      <footer className="border-t border-border bg-muted px-3 py-2 text-xs" data-harness="log">
        <strong>Asked of the host</strong>
        {log.length === 0 ? <p className="text-muted-foreground">Nothing yet.</p> : <ol className="mt-1 list-decimal pl-5 font-mono">{log.map((l, i) => <li key={i}>{l}</li>)}</ol>}
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<Harness />);
