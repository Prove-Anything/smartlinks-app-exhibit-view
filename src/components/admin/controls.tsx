// The pieces the three admin screens share: the layout picker, the on/off rows, where each detail goes,
// the two-way choice, and what a screen says while it loads or when it can't.
import type { ReactNode } from 'react';
import { ArrowLeft, Check, RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { MAX_FEATURED, placementOf, type DisplaySettings, type Layout, type ListLayout, type Placement } from '@/lib/display';
import type { FieldDef } from '@/lib/exhibit';
import { cn } from '@/lib/utils';

export const Section = ({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) => (
  <section className="rounded-lg border border-border bg-card p-4 sm:p-5">
    <h2 className="text-base font-semibold text-foreground">{title}</h2>
    {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

// --- A choice between a few things, each a card you click ----------------------------------------------

interface CardOption<T extends string> {
  value: T;
  title: string;
  description?: ReactNode;
  picture?: ReactNode;
}

export function ChoiceCards<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: CardOption<T>[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-3 sm:grid-cols-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.title}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative flex items-start gap-3 rounded-lg border-2 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              on ? 'border-primary bg-primary/5' : 'border-border bg-background hover:border-primary/50',
            )}
          >
            {o.picture && <span className="shrink-0">{o.picture}</span>}
            <span className="min-w-0 flex-1">
              <span className="block pr-6 text-sm font-medium text-foreground">{o.title}</span>
              {o.description && <span className="mt-0.5 block text-sm text-muted-foreground">{o.description}</span>}
            </span>
            <span
              aria-hidden
              className={cn(
                'absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border',
                on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background',
              )}
            >
              {on && <Check className="h-3.5 w-3.5" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A small drawing of the page: the picture block and the lines of text, in the order the layout puts them. */
const LayoutDrawing = ({ layout }: { layout: Layout }) => {
  const picture = <span className="block h-7 w-full rounded-sm bg-primary/40" />;
  const text = (
    <span className="block space-y-1">
      <span className="block h-1.5 w-4/5 rounded-sm bg-foreground/60" />
      <span className="block h-1 w-full rounded-sm bg-foreground/25" />
      <span className="block h-1 w-2/3 rounded-sm bg-foreground/25" />
    </span>
  );
  return (
    <span className="flex h-[4.5rem] w-12 flex-col justify-center gap-1.5 rounded-md border border-border bg-background p-1.5">
      {layout === 'picture-first' ? <>{picture}{text}</> : <>{text}{picture}</>}
    </span>
  );
};

export const LayoutPicker = ({ value, onChange }: { value: Layout; onChange: (v: Layout) => void }) => (
  <ChoiceCards<Layout>
    label="Layout"
    value={value}
    onChange={onChange}
    options={[
      { value: 'picture-first', title: 'Picture first', description: 'The picture leads, then the name and the words.', picture: <LayoutDrawing layout="picture-first" /> },
      { value: 'text-first', title: 'Words first', description: 'The name and the words lead, then the picture.', picture: <LayoutDrawing layout="text-first" /> },
    ]}
  />
);

// --- On / off ------------------------------------------------------------------------------------------

/** How the exhibits an exhibit lists are drawn. */
export const ListLayoutPicker = ({ value, onChange }: { value: ListLayout; onChange: (v: ListLayout) => void }) => (
  <ChoiceCards<ListLayout>
    label="How the list is shown"
    value={value}
    onChange={onChange}
    options={[
      { value: 'cards', title: 'Picture cards', description: 'Its picture where it has one, otherwise its icon. Then its name and short description.' },
      { value: 'icons', title: 'Icon cards', description: 'A small icon, its name and a line of description. Good for a long list.' },
      { value: 'list', title: 'A plain list', description: 'One to a row, with its name and the start of its description.' },
    ]}
  />
);

export const ToggleRow = ({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <div className="flex items-start justify-between gap-4 py-3">
    <label htmlFor={id} className="min-w-0 cursor-pointer">
      <span className="block text-sm font-medium text-foreground">{label}</span>
      {hint && <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>}
    </label>
    <Switch id={id} checked={checked} onCheckedChange={onChange} />
  </div>
);

/** Layout, gallery, the kind's name and the number: the choices every level can make. */
export const GeneralControls = ({
  idPrefix, settings, onChange, kindNote = true, refNote = true,
}: {
  idPrefix: string;
  settings: DisplaySettings;
  onChange: (change: Partial<DisplaySettings>) => void;
  /** Leave out "show the kind's name" where there is no kind to name. */
  kindNote?: boolean;
  /** Leave out "show your number for it" for a product that isn't an exhibit: it has no such number. */
  refNote?: boolean;
}) => (
  <div className="space-y-4">
    <LayoutPicker value={settings.layout} onChange={(layout) => onChange({ layout })} />
    <div className="divide-y divide-border">
      <ToggleRow
        id={`${idPrefix}-gallery`}
        label="Show the other pictures"
        hint="Small pictures under the main one, to tap through. Off: the main picture only."
        checked={settings.showGallery}
        onChange={(showGallery) => onChange({ showGallery })}
      />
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
  </div>
);

// --- Where each detail goes ------------------------------------------------------------------------------

const PLACES: Array<{ value: Placement; label: string }> = [
  { value: 'top', label: 'At the top' },
  { value: 'list', label: 'In the list' },
  { value: 'off', label: 'Not shown' },
];

export const DetailPlacer = ({ fields, settings, onPlace, one }: { fields: FieldDef[]; settings: DisplaySettings; onPlace: (key: string, to: Placement) => void; one: string }) => {
  const topFull = settings.featured.length >= MAX_FEATURED;
  return (
    <div>
      <ul className="divide-y divide-border">
        {fields.map((f) => {
          const at = placementOf(settings, f.key);
          return (
            <li key={f.key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
              <span className="min-w-0 text-sm font-medium text-foreground">{f.label}</span>
              <div role="radiogroup" aria-label={`Where “${f.label}” goes`} className="inline-flex rounded-md border border-border bg-background p-0.5">
                {PLACES.map((p) => {
                  const on = p.value === at;
                  const blocked = p.value === 'top' && !on && topFull;
                  return (
                    <button
                      key={p.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={blocked}
                      title={blocked ? `Up to ${MAX_FEATURED} details can sit at the top. Move one down first.` : undefined}
                      onClick={() => onPlace(f.key, p.value)}
                      className={cn(
                        'rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40',
                        on ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        A detail only shows for {/^[aeiou]/i.test(one) ? 'an' : 'a'} {one} that has it filled in. Up to {MAX_FEATURED} can sit at the top.
      </p>
    </div>
  );
};

// --- Getting about, loading, and when something can't be read ---------------------------------------------

export const BackLink = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="mb-2 inline-flex items-center gap-1.5 rounded text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <ArrowLeft className="h-4 w-4" aria-hidden />
    {label}
  </button>
);

export const PageLoading = () => (
  <div className="space-y-4 p-1" role="status" aria-label="Loading">
    <Skeleton className="h-10 w-64" />
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  </div>
);

export const LoadFailed = ({ what, onRetry }: { what: string; onRetry: () => void }) => (
  <div className="flex min-h-[320px] items-center justify-center p-6">
    <div className="max-w-sm space-y-3 text-center">
      <TriangleAlert className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden />
      <p className="text-base font-medium text-foreground">We couldn't load {what}</p>
      <p className="text-sm text-muted-foreground">Nothing has been changed. Check your connection, then try again.</p>
      <Button onClick={onRetry}>
        <RefreshCw aria-hidden />
        Try again
      </Button>
    </div>
  </div>
);

export const SaveButton = ({ dirty, saving, onSave }: { dirty: boolean; saving: boolean; onSave: () => void }) => (
  <Button onClick={onSave} disabled={!dirty || saving}>
    {saving ? 'Saving…' : 'Save'}
  </Button>
);
