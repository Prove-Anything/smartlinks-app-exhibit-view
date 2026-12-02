// The collection's screen: the settings every kind starts from, then each kind to open.
import { useMemo, useState } from 'react';
import { ChevronRight, PanelsTopLeft } from 'lucide-react';
import { toast } from 'sonner';
import { AdminPageHeader } from '@proveanything/smartlinks-utils-ui';
import { useAdminContext } from '@/hooks/useAdminContext';
import { pickSample, useCollectionDisplay, useExhibits, useKinds, useSaveCollectionDisplay } from '@/hooks/useDisplayAdmin';
import { cleanChoices, generalOf, hasGeneral, resolveDisplay, type GeneralSettings } from '@/lib/display';
import { isExhibit, kindOf } from '@/lib/exhibit';
import { LoadFailed, PageLoading, SaveButton, Section } from '@/components/admin/controls';
import { GeneralControls } from '@/components/admin/design';
import { Preview } from '@/components/admin/Preview';
import { KindIcon } from '@/components/exhibit/KindIcon';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const SettingsHomePage = () => {
  const { collectionId, appId, go } = useAdminContext();
  const kindsQ = useKinds(collectionId);
  const displayQ = useCollectionDisplay(collectionId, appId);
  const exhibitsQ = useExhibits(collectionId);
  const save = useSaveCollectionDisplay(collectionId, appId);

  const saved = useMemo<GeneralSettings>(() => generalOf(resolveDisplay([], displayQ.data?.defaults)), [displayQ.data]);
  const [draft, setDraft] = useState<GeneralSettings | null>(null);
  const general = draft ?? saved;
  const dirty = !!draft && !same(draft, saved);

  if (!collectionId) return <LoadFailed what="this screen: it wasn't told which workspace it is for" onRetry={() => window.location.reload()} />;
  if (kindsQ.isLoading || displayQ.isPending) return <PageLoading />;
  if (kindsQ.failed || displayQ.isError) {
    return <LoadFailed what="the display settings" onRetry={() => { kindsQ.retry(); void displayQ.refetch(); }} />;
  }

  const { kinds, wording } = kindsQ;
  const config = displayQ.data ?? {};

  const onSave = () =>
    save.mutate(
      (current) => ({ ...current, defaults: { ...cleanChoices(current.defaults), ...general } }),
      {
        onSuccess: () => { setDraft(null); toast.success('Saved'); },
        onError: () =>
          toast.error("That didn't save", {
            description: 'Your changes are still here. Check your connection, then try again.',
            action: { label: 'Try again', onClick: onSave },
          }),
      },
    );

  // Something real to preview with: any exhibit, with its kind's details where it has a kind.
  const sample = pickSample(exhibitsQ.data);
  const sampleKind = kinds.find((k) => k.key === kindOf(sample)?.key);
  const sampleFields = sampleKind?.fields ?? [];
  const sampleChoices = cleanChoices(sampleKind ? config.kinds?.[sampleKind.key] : undefined);
  // The details as that kind has them; layout and the rest as they are being set here.
  const previewSettings = resolveDisplay(sampleFields, { featured: sampleChoices.featured, hidden: sampleChoices.hidden }, general);

  return (
    <div className="mx-auto max-w-5xl p-3">
      <AdminPageHeader
        title="Visitor page"
        subtitle={`How your ${wording.many} are shown to the people who come to see them.`}
        icon={<PanelsTopLeft className="h-5 w-5" />}
        actions={<SaveButton dirty={dirty} saving={save.isPending} onSave={onSave} />}
      />

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Section title="1. For every kind" hint={`What every ${wording.one}'s page starts from. A kind, or a single ${wording.one}, can be set differently.`}>
            <GeneralControls idPrefix="general" settings={{ ...general, featured: [], hidden: [], listLayout: 'cards' }} onChange={(change) => setDraft(generalOf({ ...general, featured: [], hidden: [], listLayout: 'cards', ...change }))} />
          </Section>

          <Section title="2. Kind by kind" hint="Each kind has its own details. Open a kind to choose which of them sit at the top of the page, or to give it a page design of its own.">
            {kinds.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                There are no kinds yet. Kinds (artwork, fossil, animal, or your own) are added in Exhibits, under Settings, then Kinds. They appear here as soon as they are.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {kinds.map((kind) => {
                  const choices = config.kinds?.[kind.key];
                  const resolved = resolveDisplay(kind.fields, config.defaults, choices);
                  const top = resolved.featured.map((key) => kind.fields.find((f) => f.key === key)?.label).filter(Boolean);
                  return (
                    <li key={kind.key}>
                      <button
                        type="button"
                        onClick={() => go(`/kinds/${encodeURIComponent(kind.key)}`)}
                        className="flex h-full w-full items-center gap-3 rounded-lg border border-border bg-background p-3 text-left transition-colors hover:border-primary/60 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <KindIcon name={kind.icon} className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-foreground">{kind.name}</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {kind.fields.length === 0 ? 'No details for visitors yet' : top.length ? `At the top: ${top.join(', ')}` : 'Nothing at the top'}
                            {hasGeneral(choices) && ' · its own page design'}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        </div>

        {sample ? (
          <Preview
            product={sample}
            exhibit={isExhibit(sample)}
            kindName={sampleKind?.name}
            fields={sampleFields}
            settings={previewSettings}
            note={<>Shown with “{sample.name}”.</>}
          />
        ) : (
          <aside className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            {exhibitsQ.isPending ? 'Finding something to preview with…' : `Add your first ${wording.one} in Exhibits and a preview of its page appears here.`}
          </aside>
        )}
      </div>
    </div>
  );
};
