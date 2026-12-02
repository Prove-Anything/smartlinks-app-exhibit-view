// One exhibit: shown the usual way for its kind, or its own way. This is the screen Core Exhibits opens
// from an exhibit's own menu, under "Content and display".
import { useMemo, useState } from 'react';
import { PanelsTopLeft, SearchX } from 'lucide-react';
import { toast } from 'sonner';
import { AdminPageHeader } from '@proveanything/smartlinks-utils-ui';
import { useAdminContext } from '@/hooks/useAdminContext';
import { isNotFound } from '@/hooks/useExhibitPage';
import { previewListed, useAdminProduct, useCollectionDisplay, useExhibitDisplay, useExhibits, useKinds, useSaveExhibitDisplay } from '@/hooks/useDisplayAdmin';
import { cleanChoices, hasChoices, place, resolveDisplay, type DisplaySettings } from '@/lib/display';
import { includesOf, isExhibit, kindOf } from '@/lib/exhibit';
import { ChoiceCards, DetailPlacer, ListLayoutPicker, LoadFailed, PageLoading, SaveButton, Section } from '@/components/admin/controls';
import { GeneralControls } from '@/components/admin/design';
import { plainFields } from '@/lib/rich';
import { Preview } from '@/components/admin/Preview';

interface State {
  own: boolean;
  settings: DisplaySettings;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const ExhibitDisplayPage = () => {
  const { collectionId, productId, appId, go } = useAdminContext();
  const productQ = useAdminProduct(collectionId, productId);
  const kindsQ = useKinds(collectionId);
  const displayQ = useCollectionDisplay(collectionId, appId);
  const ownQ = useExhibitDisplay(collectionId, appId, productId);
  const save = useSaveExhibitDisplay(collectionId, appId, productId);
  // Only to draw the exhibits it lists in the preview: the page doesn't wait for them.
  const exhibitsQ = useExhibits(collectionId);

  const product = productQ.data;
  const exhibit = isExhibit(product);
  const kindKey = kindOf(product)?.key;
  const kind = kindsQ.kinds.find((k) => k.key === kindKey);
  const fields = useMemo(() => (exhibit ? kind?.fields ?? [] : []), [exhibit, kind]);

  const defaults = displayQ.data?.defaults;
  const kindChoices = kindKey ? displayQ.data?.kinds?.[kindKey] : undefined;
  const ownChoices = ownQ.data?.display;

  /** The usual way: the general settings, then its kind's. */
  const usual = useMemo(() => resolveDisplay(fields, defaults, kindChoices), [fields, defaults, kindChoices]);
  const saved = useMemo<State>(
    () => ({ own: hasChoices(ownChoices), settings: resolveDisplay(fields, defaults, kindChoices, ownChoices) }),
    [fields, defaults, kindChoices, ownChoices],
  );
  const [draft, setDraft] = useState<State | null>(null);
  const state = draft ?? saved;

  if (productQ.isError && isNotFound(productQ.error)) {
    return (
      <div className="flex min-h-[320px] items-center justify-center p-6">
        <div className="max-w-sm space-y-2 text-center">
          <SearchX className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden />
          <p className="text-base font-medium text-foreground">We couldn't find this one</p>
          <p className="text-sm text-muted-foreground">It may have been removed. Go back to the list and open it again.</p>
        </div>
      </div>
    );
  }
  if (productQ.isPending || kindsQ.isLoading || displayQ.isPending || ownQ.isPending) return <PageLoading />;
  if (productQ.isError || kindsQ.failed || displayQ.isError || ownQ.isError || !product) {
    return (
      <LoadFailed
        what="how this is shown"
        onRetry={() => { void productQ.refetch(); kindsQ.retry(); void displayQ.refetch(); void ownQ.refetch(); }}
      />
    );
  }

  const { wording } = kindsQ;
  const effective = state.own ? state.settings : usual;
  const savedEffective = saved.own ? saved.settings : usual;
  const dirty = !!draft && !(state.own === saved.own && same(effective, savedEffective));
  const change = (patch: Partial<DisplaySettings>) => setDraft({ own: true, settings: { ...effective, ...patch } });

  const onSave = () =>
    save.mutate(
      // Its own way saves every choice, so it stays as set whatever its kind does later. The usual way saves none.
      (current) => ({ ...current, display: state.own ? cleanChoices(effective) : {} }),
      {
        onSuccess: () => { setDraft(null); toast.success('Saved'); },
        onError: () =>
          toast.error("That didn't save", {
            description: 'Your changes are still here. Check your connection, then try again.',
            action: { label: 'Try again', onClick: onSave },
          }),
      },
    );

  // It lists others when its kind does, or when it has been given a list of its own.
  const lists = exhibit && (!!kind?.listHeading || includesOf(product).length > 0);
  const listed = lists ? { heading: kind?.listHeading ?? 'More to see', items: previewListed(product, exhibitsQ.data, kindsQ.kinds) } : undefined;
  const steps = ['Its details', 'Its page', 'Its list'].filter((s) => (s === 'Its details' ? plainFields(fields).length > 0 : s === 'Its list' ? lists : true));
  const step = (name: string) => `${steps.indexOf(name) + 2}. ${name}`;

  const usualText = !exhibit
    ? 'Shown with the general settings.'
    : kind
      ? <>Shown like every other {wording.one} of its kind ({kind.name}), and follows any change made there.</>
      : <>It has no kind, so it is shown with the general settings.</>;

  return (
    <div className="mx-auto max-w-5xl p-3">
      <AdminPageHeader
        title="Visitor page"
        subtitle={`How visitors see “${product.name ?? ''}”.`}
        icon={<PanelsTopLeft className="h-5 w-5" />}
        actions={<SaveButton dirty={dirty} saving={save.isPending} onSave={onSave} />}
      />

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          {!exhibit && (
            <p className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-foreground">
              This isn't one of your {wording.many}, so visitors see a plain page: its pictures, name and description.
            </p>
          )}

          <Section title="1. How it is shown">
            <ChoiceCards<'usual' | 'own'>
              label="How it is shown"
              value={state.own ? 'own' : 'usual'}
              onChange={(v) => setDraft({ own: v === 'own', settings: effective })}
              options={[
                { value: 'usual', title: 'The usual way', description: usualText },
                { value: 'own', title: 'Its own way', description: `Set up just for this ${exhibit ? wording.one : 'one'}. It stays as you set it.` },
              ]}
            />
            {!state.own && (
              <p className="mt-3 text-sm text-muted-foreground">
                To change the usual way,{' '}
                <button
                  type="button"
                  onClick={() => go(kind ? `/kinds/${encodeURIComponent(kind.key)}` : '/settings')}
                  className="rounded font-medium text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {kind ? `open the settings for ${kind.name}` : 'open the general settings'}
                </button>
                .
              </p>
            )}
          </Section>

          {state.own && plainFields(fields).length > 0 && (
            <Section title={step('Its details')} hint="Choose where each detail goes. The ones at the top are shown large, under the name.">
              <DetailPlacer fields={plainFields(fields)} settings={effective} one={wording.one} onPlace={(key, to) => change(place(effective, fields, key, to))} />
            </Section>
          )}

          {state.own && (
            <Section title={step('Its page')}>
              <GeneralControls idPrefix="exhibit" settings={effective} onChange={change} kindNote={exhibit && !!kind} refNote={exhibit} fields={fields} kindKey={kind?.key} />
            </Section>
          )}

          {state.own && lists && (
            <Section title={step('Its list')} hint="How the ones it lists are shown. Which ones it lists is set in Exhibits.">
              <ListLayoutPicker value={effective.listLayout} onChange={(listLayout) => change({ listLayout })} />
            </Section>
          )}
        </div>

        <Preview product={product} exhibit={exhibit} kindName={kind?.name} fields={fields} settings={effective} listed={listed} note="Changes show here before you save." />
      </div>
    </div>
  );
};
