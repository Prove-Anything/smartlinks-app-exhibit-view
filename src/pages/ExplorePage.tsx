// Explore: every exhibit in the collection, by kind, by place, or by searching. A collection-level screen.
//
// It answers two things a visitor can ask for by name (portal-framework docs/visitor-links.md):
//   browse   everything, optionally narrowed:  ?kind=<a kind>
//   place    what is in a place:               ?place=<a place>
// `link` says which was asked for, so "place" with no place opens on the list of places.
//
// An exhibit that isn't on show is left out of what is browsed. Searching does find it, marked as not on
// show, so someone looking for it by name learns that rather than finding nothing.
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, DoorOpen, MapPin, Search, SearchX, Shapes, Telescope, WifiOff, X } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { useContextParams, useOpenExhibit } from '@/hooks/useContextParams';
import { useAllExhibits, useDisplayPublic, useKindsPublic, usePlaceProductIds, usePlaces } from '@/hooks/useExplore';
import { useGuideContent } from '@/hooks/useGuideContent';
import { resolveDisplay, type DisplaySettings } from '@/lib/display';
import type { ExhibitProduct } from '@/lib/exhibit';
import { kindKeyOf, matches, onShow, placeTree, searchText, withinPlace, type KindInfo, type Place } from '@/lib/explore';
import { exploreWords } from '@/lib/guideText';
import { canOpen, open, useHost } from '@/lib/host';
import { ExhibitCard, ExhibitCardSkeleton } from '@/components/exhibit/ExhibitCard';
import { KindIcon } from '@/components/exhibit/KindIcon';
import { ActionButton, Message } from '@/components/exhibit/Message';
import { cn } from '@/lib/utils';

const GRID = 'm-0 grid list-none grid-cols-2 gap-3 p-0 @2xl:grid-cols-3 @4xl:grid-cols-4';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    className={cn(
      'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors',
      FOCUS,
      on ? 'border-primary bg-primary font-medium text-primary-foreground' : 'border-border bg-background text-foreground hover:border-primary/60',
    )}
  >
    {children}
  </button>
);

const PlaceRow = ({ place, onOpen }: { place: Place; onOpen: () => void }) => (
  <button
    type="button"
    onClick={onOpen}
    className={cn('flex w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/60', FOCUS)}
  >
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
      <DoorOpen className="h-5 w-5" aria-hidden />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-medium text-foreground">{place.name}</span>
      {place.description && <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{place.description}</span>}
    </span>
    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
  </button>
);

export const ExplorePage = () => {
  const { collectionId, appId, params } = useContextParams();
  const [, setParams] = useSearchParams();
  const { t, lang } = useLanguage();
  const { links } = useHost();
  const openExhibit = useOpenExhibit();
  const [query, setQuery] = useState('');

  const exhibitsQ = useAllExhibits(collectionId);
  const { kinds } = useKindsPublic(collectionId);
  const displayQ = useDisplayPublic(collectionId, appId);
  const placesQ = usePlaces(collectionId);
  const places = useMemo(() => placesQ.data ?? [], [placesQ.data]);

  const kindParam = params.get('kind') || undefined;
  const placeParam = params.get('place') || undefined;
  const view: 'kind' | 'place' = placeParam || params.get('view') === 'place' || (params.get('link') === 'place' && !kindParam) ? 'place' : 'kind';

  /** Move within Explore. What it was first opened about (`link`) no longer applies once the visitor chooses. */
  const show = (next: { kind?: string; place?: string; places?: boolean }) =>
    setParams((prev) => {
      const p = new URLSearchParams(prev);
      for (const key of ['kind', 'place', 'view', 'link']) p.delete(key);
      if (next.kind) p.set('kind', next.kind);
      if (next.place) p.set('place', next.place);
      else if (next.places) p.set('view', 'place');
      return p;
    });

  // Only a place the public is shown can be opened: a place asked for by its id but not in that list is "not found".
  const place = placeParam ? places.find((p) => p.id === placeParam) : undefined;
  const placeIds = useMemo(() => (place ? withinPlace(places, place.id) : []), [places, place]);
  const inPlace = usePlaceProductIds(collectionId, placeIds);

  const kindByKey = useMemo(() => new Map(kinds.map((k) => [k.key, k] as const)), [kinds]);
  // Each kind's display settings, worked out once; an exhibit with no kind gets the settings every kind starts from.
  const settingsByKind = useMemo(() => {
    const made = new Map<string, DisplaySettings>([['', resolveDisplay([], displayQ.data?.defaults)]]);
    for (const k of kinds) made.set(k.key, resolveDisplay(k.fields, displayQ.data?.defaults, displayQ.data?.kinds?.[k.key]));
    return made;
  }, [kinds, displayQ.data]);
  const settingsFor = (kind: KindInfo | undefined): DisplaySettings => settingsByKind.get(kind?.key ?? '') ?? settingsByKind.get('')!;

  const all = exhibitsQ.data?.exhibits;
  const sorted = useMemo(() => [...(all ?? [])].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', lang)), [all, lang]);
  const showing = useMemo(() => sorted.filter(onShow), [sorted]);
  const texts = useMemo(() => new Map(sorted.map((e) => [e.id, searchText(e, kindByKey.get(kindKeyOf(e) ?? ''))] as const)), [sorted, kindByKey]);

  // What Explore is showing, in words, for a guide that talks to the visitor: what it is narrowed to and
  // the names in view. It follows the same branches as the screen below, and says nothing while the screen
  // is still reading (the host then goes by what it can see).
  useGuideContent(() => {
    if (!collectionId || exhibitsQ.isError || exhibitsQ.isPending) return null;
    const title = t('explore.title');
    const namesLine = (n: number, names: string) => t('guide.explore.names', { n: String(n), names });
    const named = (e: ExhibitProduct, withKind: boolean): string => {
      const name = e.name?.trim();
      if (!name) return '';
      const away = t('card.notOnShow');
      const notes = [withKind ? kindByKey.get(kindKeyOf(e) ?? '')?.name : undefined, onShow(e) ? undefined : away.charAt(0).toLocaleLowerCase(lang) + away.slice(1)].filter(Boolean);
      return notes.length > 0 ? `${name} (${notes.join(', ')})` : name;
    };
    const fuller = exhibitsQ.data?.more ? [t('explore.more')] : [];

    const words = query.trim();
    if (words) {
      const found = sorted.filter((e) => matches(texts.get(e.id) ?? '', query));
      return exploreWords({
        title,
        showing: t('guide.explore.search', { query: words }),
        names: found.map((e) => named(e, true)),
        namesLine,
        nothing: t('explore.empty.search', { query: words }),
      });
    }

    if (view === 'kind') {
      const narrowed = kindParam ? kindByKey.get(kindParam) : undefined;
      const list = kindParam ? showing.filter((e) => kindKeyOf(e) === kindParam) : showing;
      const others = kinds.filter((k) => k.key !== kindParam && showing.some((e) => kindKeyOf(e) === k.key)).map((k) => k.name);
      return exploreWords({
        title,
        // A kind asked for that has no name here is still never named by its key.
        showing: !kindParam ? t('guide.explore.everything') : narrowed ? t('guide.explore.kind', { name: narrowed.name }) : t('guide.explore.kindUnnamed'),
        names: list.map((e) => named(e, !narrowed)),
        namesLine,
        nothing: kindParam ? t('explore.empty.kind') : t('explore.empty.all'),
        choices: [
          ...(others.length > 0 ? [t(kindParam ? 'guide.explore.otherKinds' : 'guide.explore.kindsOffered', { names: others.join('; ') })] : []),
          ...(places.length > 0 ? [t('guide.explore.byPlaceToo')] : []),
          ...fuller,
        ],
      });
    }

    if (placesQ.isPending) return null;
    if (!placeParam) {
      const tree = placeTree(places).map(({ place: top, inside }) => (inside.length > 0 ? `${top.name} (${inside.map((p) => p.name).join(', ')})` : top.name));
      return exploreWords({
        title,
        showing: t('guide.explore.places'),
        nothing: places.length === 0 ? t('explore.empty.places') : undefined,
        choices: tree.length > 0 ? [t('guide.explore.placesOffered', { names: tree.join('; ') })] : [],
      });
    }
    if (!place) return exploreWords({ title, showing: t('explore.place.missing') });
    if (inPlace.isPending) return null;
    const parent = place.parentId ? places.find((p) => p.id === place.parentId) : undefined;
    return exploreWords({
      title,
      showing: parent ? t('guide.explore.placeIn', { name: place.name, parent: parent.name }) : t('guide.explore.place', { name: place.name }),
      about: place.description ? [place.description] : [],
      names: inPlace.failed ? [] : showing.filter((e) => inPlace.ids.has(e.id)).map((e) => named(e, true)),
      namesLine,
      nothing: inPlace.failed ? t('explore.place.failed') : t('explore.empty.place'),
      choices: fuller,
    });
  });

  if (!collectionId) {
    return <Message icon={<Telescope className="h-10 w-10" aria-hidden />} title={t('state.none.title')} body={t('state.none.body')} />;
  }
  if (exhibitsQ.isError) {
    return (
      <Message
        icon={<WifiOff className="h-10 w-10" aria-hidden />}
        title={t('explore.failed.title')}
        body={t('state.failed.body')}
        action={<ActionButton onClick={() => void exhibitsQ.refetch()}>{t('common.retry')}</ActionButton>}
      />
    );
  }

  const loading = exhibitsQ.isPending;
  const searching = query.trim().length > 0;
  const more = !!exhibitsQ.data?.more;
  // A kind with nothing on show isn't offered, unless it is the one that was asked for.
  const offered = kinds.filter((k) => more || k.key === kindParam || showing.some((e) => kindKeyOf(e) === k.key));
  const kind = kindParam ? kindByKey.get(kindParam) : undefined;

  const cards = (list: ExhibitProduct[], nameKind: boolean) => (
    <ul className={GRID}>
      {list.map((e) => {
        const k = kindByKey.get(kindKeyOf(e) ?? '');
        return (
          <li key={e.id} className="min-w-0">
            <ExhibitCard product={e} kind={k} settings={settingsFor(k)} lang={lang} t={t} showKind={nameKind} onOpen={() => openExhibit(e.id)} />
          </li>
        );
      })}
    </ul>
  );
  const skeleton = (
    <div className={GRID} role="status" aria-label={t('state.loading')}>
      {Array.from({ length: 6 }, (_, i) => (
        <ExhibitCardSkeleton key={i} />
      ))}
    </div>
  );
  const nothing = (text: string, action?: React.ReactNode) => (
    <Message small icon={<SearchX className="h-8 w-8" aria-hidden />} title={text} action={action} />
  );
  const seeEverything = <ActionButton quiet onClick={() => show({})}>{t('explore.seeEverything')}</ActionButton>;

  let body: React.ReactNode;
  if (loading) {
    body = skeleton;
  } else if (searching) {
    const found = sorted.filter((e) => matches(texts.get(e.id) ?? '', query));
    body = (
      <>
        <p className="m-0 text-sm text-muted-foreground" role="status">
          {found.length === 0 ? '' : found.length === 1 ? t('explore.found.one') : t('explore.found.many', { n: String(found.length) })}
        </p>
        {found.length === 0 ? nothing(t('explore.empty.search', { query: query.trim() })) : cards(found, true)}
      </>
    );
  } else if (view === 'kind') {
    const list = kindParam ? showing.filter((e) => kindKeyOf(e) === kindParam) : showing;
    body = (
      <>
        {offered.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('explore.kinds')}>
            <Chip on={!kindParam} onClick={() => show({})}>
              {t('explore.everything')}
            </Chip>
            {offered.map((k) => (
              <Chip key={k.key} on={k.key === kindParam} onClick={() => show({ kind: k.key })}>
                <KindIcon name={k.icon} className="h-4 w-4" />
                {k.name}
              </Chip>
            ))}
          </div>
        )}
        {list.length === 0
          ? nothing(kindParam ? t('explore.empty.kind') : t('explore.empty.all'), kindParam ? seeEverything : undefined)
          : cards(list, !kind)}
      </>
    );
  } else if (!placeParam) {
    body =
      placesQ.isPending ? (
        skeleton
      ) : places.length === 0 ? (
        nothing(t('explore.empty.places'), seeEverything)
      ) : (
        <>
          <p className="m-0 text-sm text-muted-foreground">{t('explore.choosePlace')}</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {placeTree(places).map(({ place: top, inside }) => (
              <li key={top.id}>
                <PlaceRow place={top} onOpen={() => show({ place: top.id })} />
                {inside.length > 0 && (
                  <ul className="m-0 mt-2 flex list-none flex-col gap-2 border-l-2 border-border p-0 pl-3 ml-4">
                    {inside.map((p) => (
                      <li key={p.id}>
                        <PlaceRow place={p} onOpen={() => show({ place: p.id })} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </>
      );
  } else {
    const parent = place?.parentId ? places.find((p) => p.id === place.parentId) : undefined;
    const list = showing.filter((e) => inPlace.ids.has(e.id));
    const back = (
      <button type="button" onClick={() => show({ places: true })} className={cn('inline-flex items-center gap-1.5 self-start rounded text-sm font-medium text-primary', FOCUS)}>
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t('explore.allPlaces')}
      </button>
    );
    body = placesQ.isPending ? (
      skeleton
    ) : !place ? (
      nothing(t('explore.place.missing'), places.length > 0 ? <ActionButton quiet onClick={() => show({ places: true })}>{t('explore.allPlaces')}</ActionButton> : seeEverything)
    ) : (
      <>
        {back}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            {parent && <p className="m-0 text-xs font-medium uppercase tracking-wider text-muted-foreground">{parent.name}</p>}
            <h2 className="m-0 text-xl font-semibold text-foreground">{place.name}</h2>
            {place.description && <p className="m-0 mt-1 text-sm text-muted-foreground">{place.description}</p>}
          </div>
          {canOpen(links, 'where') && (
            <ActionButton quiet onClick={() => open(links, 'where', { place: place.id })}>
              <MapPin className="h-4 w-4" aria-hidden />
              {t('explore.findPlace')}
            </ActionButton>
          )}
        </div>
        {inPlace.isPending
          ? skeleton
          : inPlace.failed
            ? nothing(t('explore.place.failed'), <ActionButton quiet onClick={inPlace.retry}>{t('common.retry')}</ActionButton>)
            : list.length === 0
              ? nothing(t('explore.empty.place'))
              : cards(list, true)}
      </>
    );
  }

  return (
    <section className="@container w-full text-foreground">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 @3xl:px-8 @3xl:py-10">
        <h1 className="m-0 text-3xl font-semibold leading-tight @3xl:text-4xl">{t('explore.title')}</h1>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('explore.search')}
            aria-label={t('explore.search')}
            enterKeyHint="search"
            className={cn(
              'h-11 w-full rounded-lg border border-border bg-background pl-9 pr-10 text-base text-foreground placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:appearance-none',
              FOCUS,
            )}
          />
          {searching && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t('explore.clearSearch')}
              className={cn('absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground', FOCUS)}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>

        {/* By kind or by place: offered only where the business has places a visitor can see. */}
        {!searching && places.length > 0 && (
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('explore.browseBy')}>
            {(
              [
                { id: 'kind', label: t('explore.byKind'), icon: <Shapes className="h-4 w-4" aria-hidden />, go: () => show({}) },
                { id: 'place', label: t('explore.byPlace'), icon: <MapPin className="h-4 w-4" aria-hidden />, go: () => show({ places: true }) },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={view === o.id}
                onClick={o.go}
                className={cn(
                  'flex h-11 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors',
                  FOCUS,
                  view === o.id ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary/60 hover:text-foreground',
                )}
              >
                {o.icon}
                {o.label}
              </button>
            ))}
          </div>
        )}

        {body}

        {more && !loading && <p className="m-0 text-center text-xs text-muted-foreground">{t('explore.more')}</p>}
      </div>
    </section>
  );
};
