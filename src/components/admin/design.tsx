// The page's design, as the three admin screens set it: a ready-made design to start from, where the
// picture goes, how the page is read, its sections (order, on or off, their names), its colour and
// lettering, and the small print. One set of controls, so a kind, a single exhibit and the general
// settings are all set the same way.
import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Binoculars, Bone, Amphora, Camera, Check, FlaskConical, LayoutList, Leaf, Palette, TrainFront, type LucideIcon } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import {
  MAX_LABEL, generalOf, isColour, isNameable, moveSection, richKeyOf, sectionsFor, switchSection,
  type BuiltInSection, type DisplaySettings, type Hero, type Mode, type TypeStyle,
} from '@/lib/display';
import type { FieldDef } from '@/lib/exhibit';
import type { RichType } from '@/lib/rich';
import { ACCENTS, TYPE_FONTS } from '@/lib/look';
import { TEMPLATES, applyTemplate, suggestedFor, templateInForce } from '@/lib/templates';
import { ChoiceCards, LayoutPicker, ToggleRow } from '@/components/admin/controls';
import { cn } from '@/lib/utils';

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const Part = ({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) => (
  <div>
    <h3 className="text-sm font-semibold text-foreground">{title}</h3>
    {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
    <div className="mt-3">{children}</div>
  </div>
);

// --- A ready-made design ----------------------------------------------------------------------------

const TEMPLATE_ICONS: Record<string, LucideIcon> = {
  'layout-list': LayoutList, palette: Palette, bone: Bone, amphora: Amphora, leaf: Leaf, 'train-front': TrainFront,
  'flask-conical': FlaskConical, camera: Camera, binoculars: Binoculars,
};

const TemplatePicker = ({ settings, onChange, kindKey }: { settings: DisplaySettings; onChange: (change: Partial<DisplaySettings>) => void; kindKey?: string }) => {
  const inForce = templateInForce(generalOf(settings))?.id;
  // The design made for this kind, where it is one of the ready-made kinds. A suggestion, nothing more.
  const suggested = suggestedFor(kindKey)?.id;
  return (
    <ul className="grid list-none gap-2 p-0 sm:grid-cols-2" data-design="templates">
      {TEMPLATES.map((tpl) => {
        const on = tpl.id === inForce;
        const Icon = TEMPLATE_ICONS[tpl.icon] ?? LayoutList;
        return (
          <li key={tpl.id}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onChange(applyTemplate(tpl))}
              className={cn(
                'relative flex h-full w-full items-start gap-3 rounded-lg border-2 p-3 text-left transition-colors',
                on ? 'border-primary bg-primary/5' : 'border-border bg-background hover:border-primary/50',
                FOCUS,
              )}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white"
                style={{ backgroundColor: isColour(tpl.design.accent) ? tpl.design.accent : '#475569' }}
                aria-hidden
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block pr-6 text-sm font-medium text-foreground">{tpl.name}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{tpl.description}</span>
                {tpl.id === suggested && (
                  <span data-design="suggested" className="mt-1.5 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    Suggested for this kind
                  </span>
                )}
              </span>
              {on && (
                <span aria-hidden className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
};

// --- The picture, when it leads ----------------------------------------------------------------------

const HeroDrawing = ({ hero }: { hero: Hero }) => (
  <span className="flex h-[4.5rem] w-12 flex-col gap-1.5 rounded-md border border-border bg-background p-1.5">
    {hero === 'banner' ? (
      <span className="-mx-1.5 -mt-1.5 flex h-9 items-end rounded-t-[5px] bg-primary/40 p-1">
        <span className="block h-1.5 w-3/4 rounded-sm bg-white" />
      </span>
    ) : (
      <>
        <span className="mx-auto block h-7 w-4/5 rounded-sm bg-primary/40" />
        <span className="block h-1.5 w-4/5 rounded-sm bg-foreground/60" />
      </>
    )}
    <span className="block h-1 w-full rounded-sm bg-foreground/25" />
    <span className="block h-1 w-2/3 rounded-sm bg-foreground/25" />
  </span>
);

const HeroPicker = ({ value, onChange }: { value: Hero; onChange: (v: Hero) => void }) => (
  <ChoiceCards<Hero>
    label="How the leading picture is shown"
    value={value}
    onChange={onChange}
    options={[
      { value: 'whole', title: 'Shown whole', description: 'Nothing is cropped. Right for an artwork or an object.', picture: <HeroDrawing hero="whole" /> },
      { value: 'banner', title: 'A banner', description: 'Across the top, cropped to fit, with the name on it.', picture: <HeroDrawing hero="banner" /> },
    ]}
  />
);

// --- How the page is read ------------------------------------------------------------------------------

const ModeDrawing = ({ mode }: { mode: Mode }) => {
  const line = (w: string) => <span className={cn('block h-1 rounded-sm bg-foreground/25', w)} />;
  return (
    <span className="flex h-[4.5rem] w-12 flex-col justify-center gap-1.5 rounded-md border border-border bg-background p-1.5">
      {mode === 'scroll' && <>{line('w-full')}{line('w-4/5')}{line('w-full')}{line('w-2/3')}{line('w-full')}{line('w-3/4')}</>}
      {mode === 'jump' && (
        <>
          <span className="flex gap-0.5">
            <span className="h-2 w-3 rounded-full bg-primary/50" />
            <span className="h-2 w-3 rounded-full bg-primary/50" />
            <span className="h-2 w-3 rounded-full bg-primary/50" />
          </span>
          {line('w-full')}{line('w-4/5')}{line('w-full')}{line('w-2/3')}
        </>
      )}
      {mode === 'cards' && (
        <>
          <span className="flex gap-0.5">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="h-2 w-2 rounded-full bg-foreground/25" />
            <span className="h-2 w-2 rounded-full bg-foreground/25" />
          </span>
          <span className="flex flex-1 flex-col justify-center gap-1 rounded-sm border border-primary/50 p-1">{line('w-full')}{line('w-2/3')}</span>
        </>
      )}
      {mode === 'fold' && (
        <>
          <span className="flex flex-col gap-1 rounded-sm border border-primary/50 p-1">
            <span className="block h-1 w-2/3 rounded-sm bg-foreground/60" />
            {line('w-full')}
          </span>
          <span className="block h-2.5 rounded-sm border border-border" />
          <span className="block h-2.5 rounded-sm border border-border" />
        </>
      )}
    </span>
  );
};

const ModePicker = ({ value, onChange }: { value: Mode; onChange: (v: Mode) => void }) => (
  <ChoiceCards<Mode>
    label="How the page is read"
    value={value}
    onChange={onChange}
    options={[
      { value: 'scroll', title: 'One page', description: 'Everything, top to bottom.', picture: <ModeDrawing mode="scroll" /> },
      { value: 'jump', title: 'One page, with a jump bar', description: 'The sections’ names at the top. A tap goes to that part.', picture: <ModeDrawing mode="jump" /> },
      { value: 'cards', title: 'A card at a time', description: 'One section on screen, with numbered steps and Next. A swipe works too.', picture: <ModeDrawing mode="cards" /> },
      { value: 'fold', title: 'Folded', description: 'Each section under its name. A tap opens it. The first starts open.', picture: <ModeDrawing mode="fold" /> },
    ]}
  />
);

// --- The sections -----------------------------------------------------------------------------------------

const SECTION_WORDS: Record<BuiltInSection, { name: string; hint: string; usual?: string }> = {
  top: { name: 'The details at the top', hint: 'The few details shown large.', usual: 'At a glance' },
  about: { name: 'The description', hint: 'The sentence or two about it.', usual: 'About' },
  links: { name: 'The buttons that lead on', hint: 'Find where it is, see more like it. Shown when the site has somewhere for them to go.' },
  pictures: { name: 'The pictures', hint: 'Where the pictures come when the words lead the page.', usual: 'Pictures' },
  details: { name: 'The other details', hint: 'The rest of its details, as a list.', usual: 'Details' },
  listed: { name: 'The list of others it shows', hint: 'For one that lists others. The list’s heading is set in Exhibits.' },
};

/** What a richer detail's section is, in a line. Its name is the detail's own. */
const RICH_HINTS: Record<RichType, string> = {
  timeline: 'A timeline: dated entries, in order.',
  quote: 'A quote, and who said it.',
  facts: 'A list of short facts.',
  audio: 'A recording to play, with what it says written out.',
  compare: 'Two pictures of the same view, with a line to slide between them.',
};

const MoveButton = ({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    disabled={disabled}
    onClick={onClick}
    className={cn('flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-foreground hover:border-primary/60 disabled:cursor-not-allowed disabled:opacity-30', FOCUS)}
  >
    {children}
  </button>
);

const SectionOrder = ({ idPrefix, settings, onChange, fields }: { idPrefix: string; settings: DisplaySettings; onChange: (change: Partial<DisplaySettings>) => void; fields: FieldDef[] }) => {
  // A picture that leads the page isn't one of the sections: it has its place already.
  const leads = settings.layout === 'picture-first';
  // With the kind's richer details in their places, whatever level the sections in force came from.
  const all = sectionsFor(settings.sections, fields);
  const rows = all.filter((s) => !(leads && s.id === 'pictures'));
  const rename = (id: BuiltInSection, label: string) => onChange({ labels: { ...settings.labels, [id]: label.slice(0, MAX_LABEL) } });
  const wordsOf = (id: string): { name: string; hint: string; usual?: string } => {
    const field = fields.find((f) => f.key === richKeyOf(id));
    if (field) return { name: field.label, hint: `${RICH_HINTS[field.type as RichType] ?? ''} Filled in on each one, in Exhibits.`.trim() };
    return SECTION_WORDS[id as BuiltInSection];
  };
  const hasRich = rows.some((s) => richKeyOf(s.id) !== undefined);
  return (
    <div data-design="sections">
      <ol className="m-0 list-none divide-y divide-border rounded-lg border border-border p-0">
        {rows.map((s, i) => {
          const w = wordsOf(s.id);
          const at = all.findIndex((x) => x.id === s.id);
          // Moving steps over a picture row that isn't listed, so one press always moves it one row here.
          const step = (by: -1 | 1): Partial<DisplaySettings> => {
            let next = moveSection(all, s.id, by);
            const over = all[at + by];
            if (leads && over?.id === 'pictures') next = moveSection(next, s.id, by);
            return { sections: next };
          };
          return (
            <li key={s.id} data-section-row={s.id} className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5', s.off && 'bg-muted/40')}>
              <span className="flex shrink-0 gap-1">
                <MoveButton label={`Move “${w.name}” up`} disabled={i === 0} onClick={() => onChange(step(-1))}>
                  <ArrowUp className="h-4 w-4" aria-hidden />
                </MoveButton>
                <MoveButton label={`Move “${w.name}” down`} disabled={i === rows.length - 1} onClick={() => onChange(step(1))}>
                  <ArrowDown className="h-4 w-4" aria-hidden />
                </MoveButton>
              </span>
              <label htmlFor={`${idPrefix}-section-${s.id}`} className="min-w-[9rem] flex-1 cursor-pointer">
                <span className={cn('block text-sm font-medium', s.off ? 'text-muted-foreground' : 'text-foreground')}>
                  {i + 1}. {w.name}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{w.hint}</span>
              </label>
              {isNameable(s.id) && (
                <input
                  type="text"
                  aria-label={`A name for “${w.name}”`}
                  value={settings.labels[s.id] ?? ''}
                  maxLength={MAX_LABEL}
                  placeholder={w.usual}
                  disabled={s.off}
                  onChange={(e) => isNameable(s.id) && rename(s.id, e.target.value)}
                  className={cn('h-9 w-36 rounded-md border border-input bg-background px-2.5 text-sm text-foreground placeholder:text-muted-foreground disabled:opacity-50', FOCUS)}
                />
              )}
              <Switch id={`${idPrefix}-section-${s.id}`} checked={!s.off} onCheckedChange={(on) => onChange({ sections: switchSection(all, s.id, on) })} />
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">
        A section only shows when it has something in it. A name you give one is its heading: without a name it is called what the box suggests
        {settings.mode === 'scroll' ? ', and on one page most sections have no heading at all' : ''}.
        {leads && ' The picture leads the page, so it isn’t in this list.'}
        {hasRich && ' A timeline, a quote and the like always carry their own name, the one given in Exhibits.'}
      </p>
    </div>
  );
};

// --- Colour and lettering -------------------------------------------------------------------------------

const AccentPicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const other = isColour(value) && !ACCENTS.some((a) => a.value === value);
  const swatch = (on: boolean) => cn('flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform', on ? 'scale-110 border-foreground' : 'border-transparent hover:scale-105', FOCUS);
  return (
    <div role="radiogroup" aria-label="The page’s colour" className="flex flex-wrap items-center gap-2" data-design="accent">
      <button
        type="button"
        role="radio"
        aria-checked={!isColour(value)}
        onClick={() => onChange('')}
        className={cn(
          'inline-flex h-9 items-center rounded-full border-2 px-3 text-sm font-medium',
          !isColour(value) ? 'border-primary bg-primary/5 text-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary/50',
          FOCUS,
        )}
      >
        The site’s own
      </button>
      {ACCENTS.map((a) => (
        <button key={a.value} type="button" role="radio" aria-checked={a.value === value} aria-label={a.name} title={a.name} onClick={() => onChange(a.value)} className={swatch(a.value === value)} style={{ backgroundColor: a.value }}>
          {a.value === value && <Check className="h-4 w-4 text-white" aria-hidden />}
        </button>
      ))}
      <label className={cn('inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border-2 pl-1 pr-3 text-sm font-medium', other ? 'border-primary bg-primary/5 text-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary/50')}>
        <input
          type="color"
          value={isColour(value) ? value : '#475569'}
          onChange={(e) => onChange(e.target.value.toLowerCase())}
          aria-label="Another colour"
          className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
        />
        Another colour
      </label>
    </div>
  );
};

const Sample = ({ type }: { type: TypeStyle }) => (
  <span className="flex h-12 w-12 items-center justify-center rounded-md border border-border bg-background text-xl font-semibold text-foreground" style={{ fontFamily: TYPE_FONTS[type].heading }}>
    Aa
  </span>
);

const TypePicker = ({ value, onChange }: { value: TypeStyle; onChange: (v: TypeStyle) => void }) => (
  <ChoiceCards<TypeStyle>
    label="The lettering"
    value={value}
    onChange={onChange}
    options={[
      { value: 'site', title: 'The site’s own', description: 'Whatever the site the page sits in uses.', picture: <Sample type="site" /> },
      { value: 'classic', title: 'Classic', description: 'Headings in a serif. Suits a gallery.', picture: <Sample type="classic" /> },
      { value: 'modern', title: 'Modern', description: 'Clean and plain throughout.', picture: <Sample type="modern" /> },
      { value: 'friendly', title: 'Friendly', description: 'Rounder letters where the phone has them. Suits a family day out.', picture: <Sample type="friendly" /> },
    ]}
  />
);

// --- All of it ------------------------------------------------------------------------------------------------

/** The page's design: the choices every level can make. */
export const GeneralControls = ({
  idPrefix, settings, onChange, kindNote = true, refNote = true, fields = [], kindKey,
}: {
  idPrefix: string;
  settings: DisplaySettings;
  onChange: (change: Partial<DisplaySettings>) => void;
  /** The kind's details a visitor may see: its richer ones (a timeline, a quote) are sections to place. */
  fields?: FieldDef[];
  /** The kind being set, so the design made for it can be pointed out. */
  kindKey?: string;
  /** Leave out "show the kind's name" where there is no kind to name. */
  kindNote?: boolean;
  /** Leave out "show your number for it" for a product that isn't an exhibit: it has no such number. */
  refNote?: boolean;
}) => (
  <div className="space-y-7">
    <Part title="Start from a ready-made design" hint="Pick the nearest, then change anything below. It doesn’t change which details are shown.">
      <TemplatePicker settings={settings} onChange={onChange} kindKey={kindKey} />
    </Part>

    <Part title="The picture">
      <div className="space-y-4">
        <LayoutPicker value={settings.layout} onChange={(layout) => onChange({ layout })} />
        {settings.layout === 'picture-first' && <HeroPicker value={settings.hero} onChange={(hero) => onChange({ hero })} />}
        <ToggleRow
          id={`${idPrefix}-gallery`}
          label="Show the other pictures"
          hint="Small pictures under the main one, to tap through. Off: the main picture only."
          checked={settings.showGallery}
          onChange={(showGallery) => onChange({ showGallery })}
        />
      </div>
    </Part>

    <Part title="How the page is read">
      <ModePicker value={settings.mode} onChange={(mode) => onChange({ mode })} />
    </Part>

    <Part title="Its sections" hint="Put them in the order you want, switch off any you don’t, and give one your own name if you like.">
      <SectionOrder idPrefix={idPrefix} settings={settings} onChange={onChange} fields={fields} />
    </Part>

    <Part title="Colour and lettering" hint="A colour of the page’s own, for its buttons, links and markers. Leave it and the page takes the site’s.">
      <div className="space-y-4">
        <AccentPicker value={settings.accent} onChange={(accent) => onChange({ accent })} />
        <TypePicker value={settings.type} onChange={(type) => onChange({ type })} />
      </div>
    </Part>

    {(kindNote || refNote) && (
      <Part title="Small print">
        <div className="divide-y divide-border">
          {kindNote && (
            <ToggleRow
              id={`${idPrefix}-kind`}
              label="Show what kind of thing it is"
              hint="A small line above the name, such as “Artwork”."
              checked={settings.showKind}
              onChange={(showKind) => onChange({ showKind })}
            />
          )}
          {refNote && (
            <ToggleRow
              id={`${idPrefix}-ref`}
              label="Show your number for it"
              hint="Your own reference, such as an accession number, at the end of the details."
              checked={settings.showRef}
              onChange={(showRef) => onChange({ showRef })}
            />
          )}
        </div>
      </Part>
    )}
  </div>
);
