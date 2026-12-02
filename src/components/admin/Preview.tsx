// What a visitor sees, beside the settings, as they are being changed (before saving). It is the same
// component the visitor's page draws with, in a phone-sized frame.
import type { ReactNode } from 'react';
import { ExhibitView } from '@/components/exhibit/ExhibitView';
import type { ExhibitProduct, FieldDef } from '@/lib/exhibit';
import type { DisplaySettings } from '@/lib/display';
import type { TranslationKey } from '@/i18n';
import en from '@/i18n/locales/en.json';

// The admin screens are in English; the preview uses the page's English wording.
const words = en as Record<string, string>;
const t = (key: TranslationKey, params?: Record<string, string>) =>
  Object.entries(params ?? {}).reduce((text, [k, v]) => text.split(`{{${k}}}`).join(v), words[key] ?? key);

interface PreviewProps {
  product: ExhibitProduct;
  exhibit: boolean;
  kindName?: string;
  fields: FieldDef[];
  settings: DisplaySettings;
  /** A line under the frame: which exhibit this is, or that it is a made-up one. */
  note?: ReactNode;
}

export const Preview = ({ product, exhibit, kindName, fields, settings, note }: PreviewProps) => (
  <aside aria-label="What a visitor sees" className="lg:sticky lg:top-3">
    <p className="mb-2 text-sm font-semibold text-foreground">What a visitor sees</p>
    <div className="mx-auto w-full max-w-[22rem] overflow-hidden rounded-[1.75rem] border-[6px] border-foreground/80 bg-background shadow-md">
      <div className="max-h-[38rem] overflow-y-auto">
        <ExhibitView product={product} exhibit={exhibit} kindName={kindName} fields={fields} settings={settings} lang="en" t={t} />
      </div>
    </div>
    {note && <p className="mx-auto mt-2 max-w-[22rem] text-center text-xs text-muted-foreground">{note}</p>}
  </aside>
);
