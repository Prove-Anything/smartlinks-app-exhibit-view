// =============================================================================
// Ready-made designs: a starting point for a kind's page, by the sort of thing it is.
//
// A design is only a set of the display choices (lib/display.ts): where the picture goes, how the page is
// read, the sections' order and names, a colour and the lettering. Choosing one fills those in; every one
// of them can then be changed. It never touches which details are shown: those belong to the kind.
//
// The names a design gives sections are in English, like any name a business types.
// =============================================================================
import { NAMEABLE, allSections, generalOf, resolveDisplay, richKeyOf, type BuiltInSection, type DisplaySettings, type GeneralSettings, type ListLayout } from '@/lib/display';

export interface Template {
  id: string;
  name: string;
  /** A lucide icon's name. The settings screen draws it. */
  icon: string;
  description: string;
  design: Partial<Design>;
  /** How its list is drawn, for a kind that lists others. */
  listLayout?: ListLayout;
  /**
   * Core Exhibits' ready-made kinds this design was made for, by key. Only ever a suggestion: a business
   * can rename a kind or make its own, so a key says nothing certain about what the kind is.
   */
  suits?: string[];
}

/** What a design sets: the page itself, not the small print (the kind's name, the number). */
type Design = Omit<GeneralSettings, 'showKind' | 'showRef'>;

/** These sections in this order, then the rest; `off` are switched off. */
const sections = (order: BuiltInSection[], off: BuiltInSection[] = []) => allSections(order.map((id) => ({ id }))).map((s) => ({ ...s, off: (off as string[]).includes(s.id) }));

const PLAIN: Design = (() => {
  const { showKind: _kind, showRef: _ref, ...design } = generalOf(resolveDisplay([]));
  return design;
})();

export const TEMPLATES: Template[] = [
  {
    id: 'plain',
    name: 'Plain',
    icon: 'layout-list',
    description: 'The picture, the name, then everything on one page. Takes the site’s own colour.',
    design: {},
  },
  {
    id: 'fine-art',
    name: 'Fine art',
    icon: 'palette',
    description: 'The work shown whole, then its details and the words about it. Quiet and classic.',
    design: { layout: 'picture-first', hero: 'whole', mode: 'scroll', type: 'classic', sections: sections(['top', 'about', 'details', 'links', 'listed']), labels: { about: 'About the work' } },
    suits: ['artwork'],
  },
  {
    id: 'natural-history',
    name: 'Natural history',
    icon: 'bone',
    description: 'A big picture with the name on it, then a card at a time: key facts, the story, more facts.',
    design: { layout: 'picture-first', hero: 'banner', mode: 'cards', accent: '#b45309', type: 'classic', sections: sections(['top', 'about', 'details', 'listed', 'links']), labels: { top: 'Key facts', about: 'The story', details: 'More facts' } },
    suits: ['specimen'],
  },
  {
    id: 'historic-object',
    name: 'Historic object',
    icon: 'amphora',
    description: 'The object shown whole, its story first, with the sections’ names at the top to jump to.',
    design: { layout: 'picture-first', hero: 'whole', mode: 'jump', accent: '#9a3412', type: 'classic', sections: sections(['about', 'top', 'details', 'links', 'listed']), labels: { about: 'About it', top: 'Key facts' } },
    suits: ['object'],
  },
  {
    id: 'living',
    name: 'Living things',
    icon: 'leaf',
    description: 'For animals and plants: a big picture, quick facts first, friendly lettering.',
    design: { layout: 'picture-first', hero: 'banner', mode: 'cards', accent: '#047857', type: 'friendly', sections: sections(['top', 'about', 'details', 'listed', 'links']), labels: { top: 'Quick facts', details: 'More about it' } },
    suits: ['animal', 'plant'],
  },
  {
    id: 'transport',
    name: 'Transport and engineering',
    icon: 'train-front',
    description: 'A big picture, then the specifications and the history, each opened with a tap.',
    design: { layout: 'picture-first', hero: 'banner', mode: 'fold', accent: '#1d4ed8', type: 'modern', sections: sections(['top', 'details', 'about', 'links', 'listed']), labels: { details: 'Specifications', about: 'History' } },
    suits: ['machine'],
  },
  {
    id: 'science',
    name: 'Science and discovery',
    icon: 'flask-conical',
    description: 'The words lead: how it works, then the facts, with the sections’ names to jump to.',
    design: { layout: 'text-first', mode: 'jump', accent: '#6d28d9', type: 'modern', sections: sections(['about', 'top', 'pictures', 'details', 'links', 'listed']), labels: { about: 'How it works' } },
    suits: ['discovery'],
  },
  {
    id: 'photography',
    name: 'Photography',
    icon: 'camera',
    description: 'The photograph shown whole with the others to tap through, and few words under it.',
    design: { layout: 'picture-first', hero: 'whole', showGallery: true, mode: 'scroll', type: 'modern', sections: sections(['about', 'top', 'details', 'links', 'listed']), labels: { about: 'About the photograph' } },
    suits: ['photograph'],
  },
  {
    id: 'viewpoint',
    name: 'Viewpoint or trail',
    icon: 'binoculars',
    description: 'For a place that points to others: a big picture, a few words, then what to see from here.',
    design: { layout: 'picture-first', hero: 'banner', mode: 'scroll', accent: '#0369a1', type: 'modern', sections: sections(['about', 'links', 'listed', 'top', 'details']) },
    listLayout: 'icons',
    suits: ['viewpoint', 'point-of-interest'],
  },
];

/** What choosing a design changes: every part of the page's design, so the result never depends on what was there. */
export const applyTemplate = (template: Template): Partial<DisplaySettings> => ({
  ...PLAIN,
  ...template.design,
  ...(template.listLayout ? { listLayout: template.listLayout } : {}),
});

/** The design alone, written one way whatever order its names were saved in, so two can be compared. */
const designOf = (s: GeneralSettings): Design => {
  const { showKind: _kind, showRef: _ref, ...design } = generalOf(s);
  const labels = Object.fromEntries(NAMEABLE.filter((id) => design.labels?.[id]?.trim()).map((id) => [id, design.labels[id]!.trim()]));
  // A kind's richer details take their places in any design, so they don't make it a different one.
  return { ...design, sections: allSections(design.sections).filter((s) => richKeyOf(s.id) === undefined), labels };
};

/** The design made for a kind with this key, when there is one: offered as a suggestion, never applied unasked. */
export const suggestedFor = (kindKey: string | undefined): Template | undefined => (kindKey ? TEMPLATES.find((tpl) => tpl.suits?.includes(kindKey)) : undefined);

/** The design these settings are, when they are exactly one of them: so the screen can mark it. */
export const templateInForce = (settings: GeneralSettings): Template | undefined => {
  const now = JSON.stringify(designOf(settings));
  return TEMPLATES.find((tpl) => JSON.stringify(designOf({ ...settings, ...PLAIN, ...tpl.design })) === now);
};
