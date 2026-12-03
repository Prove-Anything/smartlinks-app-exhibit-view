// One kind: which of its details sit at the top, which are left off, and whether it has a page design of its own.
// Works from whatever fields the kind has; no kind is known here by name.
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AdminPageHeader } from '@proveanything/smartlinks-utils-ui';
import { useAdminContext } from '@/hooks/useAdminContext';
import { madeUpExhibit, pickSample, previewListed, useCollectionDisplay, useExhibits, useKinds, useSaveCollectionDisplay } from '@/hooks/useDisplayAdmin';
import { cleanChoices, generalOf, hasGeneral, place, resolveDisplay, type DisplayChoices, type DisplaySettings } from '@/lib/display';
import { BackLink, ChoiceCards, DetailPlacer, ListLayoutPicker, LoadFailed, PageLoading, SaveButton, Section } from '@/components/admin/controls';
import { GeneralControls } from '@/components/admin/design';
import { plainFields } from '@/lib/rich';
import { Preview } from '@/components/admin/Preview';
import { KindIcon } from '@/components/exhibit/KindIcon';

interface State {
  /** The kind has its own page design (picture, sections, colour and the rest), instead of the general one. */
  own: boolean;
  settings: DisplaySettings;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const KindPage = () => {
  const { kindKey } = useParams();
  const { collectionId, productId, appId, go } = useAdminContext();
  const kindsQ = useKinds(collectionId);
  const displayQ = useCollectionDisplay(collectionId, appId);
  const exhibitsQ = useExhibits(collectionId);
  const save = useSaveCollectionDisplay(collectionId, appId);

  const kind = kindsQ.kinds.find((k) => k.key === kindKey);
  const defaults = displayQ.data?.defaults;
  const savedChoices = kindKey ? displayQ.data?.kinds?.[kindKey] : undefined;

  const saved = useMemo<State>(
    () => ({ own: hasGeneral(savedChoices), settings: resolveDisplay(kind?.fields ?? [], defaults, savedChoices) }),
    [kind, defaults, savedChoices],
  );
  const [draft, setDraft] = useState<State | null>(null);
  const state = draft ?? saved;

  // Opened from one exhibit's screen ("change the settings for its kind"): back goes back there.
  const back = <BackLink label={productId ? 'Back' : 'All kinds'} onClick={() => go('/')} />;

  if (kindsQ.isLoading || displayQ.isPending) return <PageLoading />;
  if (kindsQ.failed || displayQ.isError) {
    return <LoadFailed what="this kind's settings" onRetry={() => { kindsQ.retry(); void displayQ.refetch(); }} />;
  }
  if (!kind) {
    return (
      <div className="mx-auto max-w-5xl p-3">
        {back}
        <p className="mt-6 text-sm text-muted-foreground">This kind isn't here any more. It may have been removed in Exhibits.</p>
      </div>
    );
  }

  const { wording } = kindsQ;
  const general = generalOf(resolveDisplay([], defaults));
  // What a visitor gets: the kind's details, and either its own layout or the general one.
  const effective: DisplaySettings = state.own ? state.settings : { ...state.settings, ...general };
  const savedEffective: DisplaySettings = saved.own ? saved.settings : { ...saved.settings, ...general };
  const dirty = !!draft && !(state.own === saved.own && same(effective, savedEffective));

  const change = (patch: Partial<DisplaySettings>) => setDraft({ own: state.own, settings: { ...effective, ...patch } });

  const onSave = () => {
    const choices: DisplayChoices = {
      featured: effective.featured,
      hidden: effective.hidden,
      // Only a kind whose exhibits list others has a list to lay out.
      ...(kind.listHeading ? { listLayout: effective.listLayout } : {}),
      ...(state.own ? generalOf(effective) : {}),
    };
    save.mutate(
      (current) => ({ ...current, kinds: { ...(current.kinds ?? {}), [kind.key]: choices } }),
      {
        onSuccess: () => { setDraft(null); toast.success('Saved'); },
        onError: () =>
          toast.error("That didn't save", {
            description: 'Your changes are still here. Check your connection, then try again.',
            action: { label: 'Try again', onClick: onSave },
          }),
      },
    );
  };

  const real = pickSample(exhibitsQ.data, kind.key);
  const sample = real ?? madeUpExhibit(kind);

  return (
    <div className="mx-auto max-w-5xl p-3">
      {back}
      <AdminPageHeader
        title={kind.name}
        subtitle={`How ${wording.many} of this kind are shown to visitors.`}
        icon={<KindIcon name={kind.icon} className="h-5 w-5" />}
        actions={<SaveButton dirty={dirty} saving={save.isPending} onSave={onSave} />}
      />

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Section title="1. Its details" hint="Choose where each detail goes. The ones at the top are shown large, under the name.">
            {plainFields(kind.fields).length === 0 ? (
              <p className="text-sm text-muted-foreground">
                This kind has no details for visitors yet. Details are added in Exhibits, under Settings, then Kinds. They appear here as soon as they are.
              </p>
            ) : (
              <DetailPlacer fields={plainFields(kind.fields)} settings={effective} one={wording.one} onPlace={(key, to) => change(place(effective, kind.fields, key, to))} />
            )}
          </Section>

          <Section title="2. Its page" hint="Where the picture goes, how the page is read, its sections, its colour and lettering.">
            <ChoiceCards<'general' | 'own'>
              label="Its page"
              value={state.own ? 'own' : 'general'}
              onChange={(v) => setDraft({ own: v === 'own', settings: effective })}
              options={[
                { value: 'general', title: 'Same as every kind', description: 'Follows the general settings, and any change made to them.' },
                { value: 'own', title: 'Its own', description: 'A page design just for this kind.' },
              ]}
            />
            {state.own && (
              <div className="mt-4 border-t border-border pt-4">
                <GeneralControls idPrefix="kind" settings={effective} onChange={change} fields={kind.fields} kindKey={kind.key} />
              </div>
            )}
          </Section>

          {kind.listHeading && (
            <Section
              title="3. Its list"
              hint={<>Each {wording.one} of this kind lists others, under “{kind.listHeading}”. Choose how that list is shown. Which ones it lists, and the heading, are set in Exhibits.</>}
            >
              <ListLayoutPicker value={effective.listLayout} onChange={(listLayout) => change({ listLayout })} />
            </Section>
          )}
        </div>

        <Preview
          product={sample}
          exhibit
          kindName={kind.name}
          fields={kind.fields}
          settings={effective}
          listed={kind.listHeading ? { heading: kind.listHeading, items: previewListed(real, exhibitsQ.data, kindsQ.kinds) } : undefined}
          note={real ? <>Shown with “{real.name}”.</> : <>A made-up example: there is no {wording.one} of this kind yet.</>}
        />
      </div>
    </div>
  );
};
