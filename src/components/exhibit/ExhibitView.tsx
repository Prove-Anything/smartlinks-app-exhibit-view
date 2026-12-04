// =============================================================================
// One exhibit, as a visitor sees it. Drawing only: everything it shows is handed in, so the visitor's
// page and the admin screen's preview are the same component.
//
// The page is the name, then its sections (lib/display.ts): the details at the top, the description, the
// buttons that lead on, the pictures, the other details, the exhibits it lists, and one for each richer
// detail the kind has (a timeline, a quote, an audio guide: lib/rich.ts). The settings say which
// are shown, in what order, under what names, and how the page is read (components/exhibit/PageSections).
// The picture either leads the page (whole, or as a banner with the name on it) or is one of the sections.
//
// It is sized by its own box, not the window (container queries), so it lays out the same in a phone
// frame, in a host's page and on its own.
// =============================================================================
import type { ReactNode } from 'react';
import { EyeOff, ExternalLink } from 'lucide-react';
import { detailsOf, picturesOf, refOf, showStateOf, type Detail, type ExhibitProduct, type FieldDef } from '@/lib/exhibit';
import { isNameable, richKeyOf, sectionsFor, type BuiltInSection, type DisplaySettings } from '@/lib/display';
import { richDetailsOf } from '@/lib/rich';
import { hasListed } from '@/lib/listed';
import { lookOf } from '@/lib/look';
import { showValue } from '@/lib/format';
import { Pictures } from '@/components/exhibit/Pictures';
import { ListedExhibits, type ListedExhibitsProps } from '@/components/exhibit/ListedExhibits';
import { RichDetailView } from '@/components/exhibit/RichDetail';
import { PageSections, type Block } from '@/components/exhibit/PageSections';
import { cn } from '@/lib/utils';
import type { T, TranslationKey } from '@/i18n';

export interface ExhibitViewProps {
  product: ExhibitProduct;
  /** False for a product that isn't an exhibit: a plain page, with no details and no status line. */
  exhibit: boolean;
  kindName?: string;
  /** The kind's fields a visitor may see, in the kind's own order. */
  fields: FieldDef[];
  settings: DisplaySettings;
  lang: string;
  t: T;
  /** Buttons that lead on from this exhibit (find it, see more like it): the page's "links" section. */
  actions?: ReactNode;
  /** Above everything: the way back to where the visitor came from. */
  lead?: ReactNode;
  /** The exhibits this one lists. How they are drawn is `settings.listLayout`. */
  listed?: Omit<ListedExhibitsProps, 'layout' | 'bare'>;
  className?: string;
}

const Value = ({ detail, lang, t }: { detail: Detail; lang: string; t: ExhibitViewProps['t'] }) => {
  const shown = showValue(detail, lang, { yes: t('exhibit.yes'), no: t('exhibit.no') });
  if (shown.as === 'link') {
    return (
      <a href={shown.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-primary underline underline-offset-4">
        {shown.text}
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
      </a>
    );
  }
  if (shown.as === 'formatted') {
    // Cleaned in markdownHtml (lib/markdown.ts): only text formatting and web links get through.
    return <div className="prose prose-sm max-w-none text-inherit dark:prose-invert prose-a:text-primary" dangerouslySetInnerHTML={{ __html: shown.html }} />;
  }
  return <span className={shown.as === 'lines' ? 'whitespace-pre-line' : undefined}>{shown.text}</span>;
};

/** What a section is called when the business hasn't named it. */
const USUAL_NAME: Record<Exclude<BuiltInSection, 'links' | 'listed'>, TranslationKey> = {
  top: 'section.top',
  about: 'section.about',
  pictures: 'section.pictures',
  details: 'exhibit.details',
};

export const ExhibitView = ({ product, exhibit, kindName, fields, settings, lang, t, actions, lead, listed, className }: ExhibitViewProps) => {
  const name = product.name?.trim() || '';
  const description = typeof product.description === 'string' ? product.description.trim() : '';
  const pictures = picturesOf(product);

  const details = exhibit ? detailsOf(product, fields).filter((d) => !settings.hidden.includes(d.field.key)) : [];
  // The details at the top come in the order they were chosen in; the rest keep the kind's own order.
  const top = settings.featured.map((key) => details.find((d) => d.field.key === key)).filter((d): d is Detail => !!d);
  const rest = details.filter((d) => !top.includes(d));
  const ref = exhibit && settings.showRef ? refOf(product) : undefined;
  // The richer details that have something in them. Each is a section of its own.
  const rich = exhibit ? richDetailsOf(product, fields) : [];
  const richWords = { transcript: t('rich.transcript'), before: t('rich.before'), after: t('rich.after'), slide: t('rich.slide') };

  const state = exhibit ? showStateOf(product) : 'on_show';
  const notOnShow = state === 'on_show' ? null : state === 'on_loan' ? t('exhibit.onLoan') : state === 'gone' ? t('exhibit.gone') : t('exhibit.notOnShow');

  const hasPictures = pictures.length > 0;
  /** The picture leads the page, over the name. Otherwise it is one of the sections. */
  const leads = hasPictures && settings.layout === 'picture-first';
  const banner = leads && settings.hero === 'banner';
  const pictureWords = {
    pictureOf: (n: number, total: number) => t('exhibit.pictureOf', { n: String(n), total: String(total) }),
    showPicture: (n: number) => t('exhibit.showPicture', { n: String(n) }),
  };

  // --- The sections, in the order the settings give, leaving out any with nothing in it -----------------
  const named = (id: BuiltInSection) => (isNameable(id) ? settings.labels[id]?.trim() || '' : '');
  const usual = (id: keyof typeof USUAL_NAME) => named(id) || t(USUAL_NAME[id]);
  const blocks: Block[] = [];
  // The settings may be a level that knows nothing of this kind (the general ones): its richer details
  // take their usual places among them.
  for (const s of sectionsFor(settings.sections, exhibit ? fields : [])) {
    if (s.off) continue;
    const richKey = richKeyOf(s.id);
    if (richKey !== undefined) {
      const detail = rich.find((d) => d.field.key === richKey);
      if (detail) {
        const label = detail.field.label;
        blocks.push({ id: s.id, label, small: label, render: () => <RichDetailView rich={detail.rich} label={label} words={richWords} /> });
      }
      continue;
    }
    if (s.id === 'top' && top.length > 0) {
      blocks.push({
        id: 'top',
        label: usual('top'),
        small: named('top') || undefined,
        render: () => (
          <dl className={cn('m-0 grid gap-x-6 gap-y-4', top.length > 1 && 'grid-cols-2')}>
            {top.map((d) => (
              <div key={d.field.key} className="min-w-0">
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">{d.field.label}</dt>
                <dd className="m-0 mt-0.5 break-words text-lg font-medium leading-snug">
                  <Value detail={d} lang={lang} t={t} />
                </dd>
              </div>
            ))}
          </dl>
        ),
      });
    }
    if (s.id === 'about' && description) {
      blocks.push({
        id: 'about',
        label: usual('about'),
        small: named('about') || undefined,
        render: () => <p className="m-0 whitespace-pre-line text-base leading-relaxed">{description}</p>,
      });
    }
    if (s.id === 'links' && actions) {
      blocks.push({ id: 'links', label: '', plain: true, render: () => actions });
    }
    if (s.id === 'pictures' && hasPictures && !leads) {
      blocks.push({
        id: 'pictures',
        label: usual('pictures'),
        small: named('pictures') || undefined,
        render: () => <Pictures pictures={pictures} gallery={settings.showGallery} name={name} words={pictureWords} />,
      });
    }
    if (s.id === 'details' && (rest.length > 0 || ref)) {
      blocks.push({
        id: 'details',
        label: usual('details'),
        small: usual('details'),
        // Under a heading that already has a rule beneath it (a card, a fold) the list needs none of its own.
        render: (bare) => (
          <dl className={cn('m-0 divide-y divide-border', !bare && 'border-y border-border')}>
            {rest.map((d) => (
              <div key={d.field.key} className="grid grid-cols-[minmax(6.5rem,36%)_1fr] gap-x-4 py-2.5 text-sm">
                <dt className="text-muted-foreground">{d.field.label}</dt>
                <dd className="m-0 min-w-0 break-words">
                  <Value detail={d} lang={lang} t={t} />
                </dd>
              </div>
            ))}
            {ref && (
              <div className="grid grid-cols-[minmax(6.5rem,36%)_1fr] gap-x-4 py-2.5 text-sm">
                <dt className="text-muted-foreground">{t('exhibit.reference')}</dt>
                <dd className="m-0 min-w-0 break-words">{ref}</dd>
              </div>
            )}
          </dl>
        ),
      });
    }
    if (s.id === 'listed' && listed && hasListed(listed)) {
      blocks.push({
        id: 'listed',
        label: listed.heading,
        own: true,
        render: (bare) => <ListedExhibits {...listed} layout={settings.listLayout} bare={bare} />,
      });
    }
  }

  const scroll = settings.mode === 'scroll';
  // On a plain page the list, when it comes last, runs the full width under everything else: its cards
  // have room there on a wide screen.
  const wideList = scroll && blocks[blocks.length - 1]?.id === 'listed' ? blocks[blocks.length - 1] : undefined;
  const inColumn = wideList ? blocks.slice(0, -1) : blocks;
  // On a plain page with the words first, a wide screen puts the pictures beside the words, not among them.
  const beside = scroll && !leads ? inColumn.findIndex((b) => b.id === 'pictures') : -1;
  const twoColumns = (leads && !banner) || beside >= 0;

  const kindLine = exhibit && settings.showKind && kindName ? kindName : '';
  const words = {
    onThisPage: t('page.onThisPage'),
    next: (label: string) => t('page.next', { name: label }),
    back: t('page.back'),
    step: (n: number, total: number) => t('page.step', { n: String(n), total: String(total) }),
  };
  // A different exhibit, or a different way of reading the page: the sections start again from the first.
  const sectionsKey = `${product.id}|${settings.mode}`;

  const head =
    banner && !notOnShow ? null : (
      <div className="flex flex-col gap-1.5">
        {!banner && kindLine && <p className="m-0 text-xs font-medium uppercase tracking-wider text-muted-foreground">{kindLine}</p>}
        {!banner && name && <h1 className="m-0 text-balance text-3xl font-semibold leading-tight @3xl:text-4xl">{name}</h1>}
        {notOnShow && (
          <p className="m-0 flex items-center gap-1.5 text-sm text-muted-foreground">
            <EyeOff className="h-4 w-4 shrink-0" aria-hidden />
            {notOnShow}
          </p>
        )}
      </div>
    );

  const look = lookOf(settings);
  const width = twoColumns || banner ? 'max-w-5xl' : 'max-w-2xl';
  const column = cn('mx-auto px-4 @3xl:px-8', width);
  const stack = 'flex min-w-0 flex-col gap-6';

  return (
    <article className={cn('@container w-full text-foreground', look.className, className)} style={look.style} data-mode={settings.mode}>
      {lead && <div className={cn(column, 'pt-4')}>{lead}</div>}

      {banner && (
        <Pictures
          pictures={pictures}
          gallery={settings.showGallery}
          name={name}
          words={pictureWords}
          banner
          over={
            (kindLine || name) && (
              <div className="mx-auto flex max-w-5xl flex-col gap-1">
                {kindLine && <p className="m-0 text-xs font-medium uppercase tracking-wider text-white/85">{kindLine}</p>}
                {name && <h1 className="m-0 text-balance text-3xl font-semibold leading-tight text-white @3xl:text-4xl">{name}</h1>}
              </div>
            )
          }
          className={cn('mx-auto max-w-5xl', lead && 'mt-3')}
        />
      )}

      {twoColumns ? (
        <div className={cn(column, 'grid gap-6 py-6 @3xl:grid-cols-2 @3xl:gap-x-10 @3xl:py-10', beside >= 0 && '@3xl:grid-rows-[auto_1fr]')}>
          {leads ? (
            <>
              <Pictures pictures={pictures} gallery={settings.showGallery} name={name} words={pictureWords} />
              <div className={stack}>
                {head}
                <PageSections key={sectionsKey} blocks={inColumn} mode={settings.mode} words={words} />
              </div>
            </>
          ) : (
            <>
              <div className={cn(stack, '@3xl:col-start-1 @3xl:row-start-1')}>
                {head}
                <PageSections blocks={inColumn.slice(0, beside)} mode="scroll" words={words} />
              </div>
              <div className="min-w-0 @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1">
                <PageSections blocks={[inColumn[beside]]} mode="scroll" words={words} />
              </div>
              {inColumn.length > beside + 1 && (
                <div className={cn(stack, '@3xl:col-start-1 @3xl:row-start-2')}>
                  <PageSections blocks={inColumn.slice(beside + 1)} mode="scroll" words={words} />
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        (head || inColumn.length > 0) && (
          <div className={cn('mx-auto px-4 py-6 @3xl:px-8 @3xl:py-10', banner ? 'max-w-3xl' : 'max-w-2xl', stack)}>
            {head}
            <PageSections key={sectionsKey} blocks={inColumn} mode={settings.mode} words={words} />
          </div>
        )
      )}

      {wideList && <div className={cn(column, 'pb-8')}>{wideList.render(false)}</div>}
    </article>
  );
};
