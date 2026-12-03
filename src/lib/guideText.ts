// =============================================================================
// What a screen shows, in plain words, for an assistant that talks to the visitor (Portal's voice and
// text guide). The guide can't read an exhibit's own facts from the server, so what the page says here is
// all it knows about what the visitor is looking at.
//
// Rules, the same as the page's own:
//   - only what a visitor can see: public details the page shows, never anything kept inside the business;
//   - labels and names, never a key or an id;
//   - short lines a guide could read aloud.
// Nothing here reads `product.admin`, and no function takes an id to print.
// =============================================================================
import { detailsOf, refOf, showStateOf, type Detail, type ExhibitProduct, type FieldDef } from '@/lib/exhibit';
import { richSection, sectionOn, type DisplaySettings } from '@/lib/display';
import { richDetailsOf, type Rich } from '@/lib/rich';
import { showValue } from '@/lib/format';

/** The most a host takes. */
export const MOST_WORDS = 12_000;
/** A listed exhibit's description is cut to about this, so a long list still fits. */
const LISTED_DESCRIPTION = 260;
/** A listed exhibit brings this many of its details: the ones at the top of its own page. */
const LISTED_DETAILS = 2;
/** What a recording says is cut to about this: a guide needs the gist, and the rest of the page too. */
const TRANSCRIPT = 1_500;

export interface ScreenWords {
  title: string;
  content: string;
}

const oneLine = (s: unknown): string => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '');
/** End it like a sentence, so lines read aloud don't run together. */
const sentence = (s: string): string => (!s ? '' : /[.!?…:]$/.test(s) ? s : `${s}.`);
/** Cut at a word, and say that it was cut. */
export const clip = (s: string, most: number): string => (s.length <= most ? s : `${s.slice(0, most - 1).replace(/\s+\S*$/, '')}…`);

interface ValueWords {
  yes: string;
  no: string;
}

const detailLine = (d: Detail, lang: string, words: ValueWords): string => {
  const shown = showValue(d, lang, words);
  const value = oneLine(shown.text);
  return value ? `${d.field.label}: ${value}` : '';
};

/**
 * The details the page shows: the ones at the top first, then the rest. A section the page has switched
 * off takes its details with it.
 */
const shownDetails = (product: ExhibitProduct, fields: FieldDef[], settings: DisplaySettings): Detail[] => {
  const details = detailsOf(product, fields).filter((d) => !settings.hidden.includes(d.field.key));
  const top = settings.featured.map((key) => details.find((d) => d.field.key === key)).filter((d): d is Detail => !!d);
  return [...(sectionOn(settings, 'top') ? top : []), ...(sectionOn(settings, 'details') ? details.filter((d) => !top.includes(d)) : [])];
};

interface RichGuideWords {
  /** "There is a recording to play." */
  recording: string;
  /** "What the recording says" */
  recordingSays: string;
  /** "Two pictures to compare: {{before}} and {{after}}" */
  compare: (before: string, after: string) => string;
  before: string;
  after: string;
}

/** A richer detail, as lines under its own name. */
const richLines = (label: string, rich: Rich, words: RichGuideWords): string[] => {
  const head = sentence(`${oneLine(label)}:`);
  switch (rich.type) {
    case 'timeline':
      return [head, ...rich.entries.map((e) => [oneLine(e.date) && `${oneLine(e.date)}:`, sentence(oneLine(e.title)), sentence(oneLine(e.text))].filter(Boolean).join(' '))];
    case 'quote': {
      const who = [rich.quote.by, rich.quote.role].map(oneLine).filter(Boolean).join(', ');
      return [head, `“${oneLine(rich.quote.text)}”${who ? ` (${who})` : ''}`];
    }
    case 'facts':
      return [head, ...rich.facts.map((f) => sentence(oneLine(f)))];
    case 'audio': {
      const says = oneLine(rich.audio.transcript);
      return [head, sentence(words.recording), ...(says ? [`${words.recordingSays}: ${sentence(clip(says, TRANSCRIPT))}`] : [])];
    }
    case 'compare':
      return [head, sentence(words.compare(oneLine(rich.before.label) || words.before, oneLine(rich.after.label) || words.after))];
  }
};

export interface ListedWords {
  product: ExhibitProduct;
  /** What the exhibit listing it says about it, true from there only ("About 3 miles east"). */
  note?: string;
  /** Its own kind's public fields and display settings: which of its details lead. */
  fields: FieldDef[];
  settings: DisplaySettings;
}

export interface ExhibitWordsInput {
  product: ExhibitProduct;
  /** False for a product that isn't an exhibit: its name and description only. */
  exhibit: boolean;
  kindName?: string;
  fields: FieldDef[];
  settings: DisplaySettings;
  lang: string;
  /** The exhibits it lists, already narrowed to the ones the page shows, under the heading the page uses. */
  listed?: { heading: string; items: ListedWords[] };
  words: ValueWords & RichGuideWords & {
    /** "Kind: Viewpoint." */
    kind: (name: string) => string;
    onShow: string;
    notOnShow: string;
    onLoan: string;
    gone: string;
    /** The label for the business's own number. */
    reference: string;
  };
}

/** One exhibit's page. */
export const exhibitWords = ({ product, exhibit, kindName, fields, settings, lang, listed, words }: ExhibitWordsInput): ScreenWords => {
  const name = oneLine(product.name);
  const lines: string[] = [];
  if (name) lines.push(sentence(name));
  if (exhibit && kindName) lines.push(sentence(words.kind(kindName)));
  if (exhibit) {
    const state = showStateOf(product);
    lines.push(sentence(state === 'on_show' ? words.onShow : state === 'on_loan' ? words.onLoan : state === 'gone' ? words.gone : words.notOnShow));
  }
  const description = sectionOn(settings, 'about') ? oneLine(product.description) : '';
  if (description) lines.push(sentence(description));
  if (exhibit) {
    for (const d of shownDetails(product, fields, settings)) {
      const line = detailLine(d, lang, words);
      if (line) lines.push(sentence(line));
    }
    const ref = settings.showRef && sectionOn(settings, 'details') ? refOf(product) : undefined;
    if (ref) lines.push(sentence(`${words.reference}: ${ref}`));
    // The richer details, each under its own name. One whose section is switched off is left out.
    for (const d of richDetailsOf(product, fields)) {
      if (sectionOn(settings, richSection(d.field.key))) lines.push('', ...richLines(d.field.label, d.rich, words));
    }
  }

  if (listed && listed.items.length > 0 && sectionOn(settings, 'listed')) {
    lines.push('', sentence(`${oneLine(listed.heading)}:`));
    for (const item of listed.items) {
      const parts = [oneLine(item.product.name), oneLine(item.note), clip(oneLine(item.product.description), LISTED_DESCRIPTION)];
      const details = shownDetails(item.product, item.fields, item.settings)
        .filter((d) => item.settings.featured.includes(d.field.key))
        .slice(0, LISTED_DETAILS);
      for (const d of details) parts.push(detailLine(d, lang, words));
      const line = parts.filter(Boolean).map(sentence).join(' ');
      if (line) lines.push(line);
    }
  }

  return { title: name, content: clip(lines.join('\n').trim(), MOST_WORDS) };
};

export interface ExploreWordsInput {
  title: string;
  /** What the screen is narrowed to, as a sentence: "Showing only this kind: Artwork." */
  showing: string;
  /** More about that, when there is any: the place's description, which floor it is on. */
  about?: string[];
  /** The exhibits in view, as the visitor reads them ("Giant ammonite (Fossil or specimen)"). */
  names?: string[];
  /** "On the screen (8): …" */
  namesLine?: (n: number, names: string) => string;
  /** What it says when nothing is in view. */
  nothing?: string;
  /** What else the visitor could choose: "Kinds to choose from: …", "Places: …". */
  choices?: string[];
}

/** How many names are written out. A longer list says how many there are and names the first of them. */
const MOST_NAMES = 150;

/** Explore: what it is narrowed to and what is in view. */
export const exploreWords = ({ title, showing, about = [], names, namesLine, nothing, choices = [] }: ExploreWordsInput): ScreenWords => {
  const lines = [sentence(oneLine(showing)), ...about.map((a) => sentence(oneLine(a))).filter(Boolean)];
  if (names && names.length > 0) {
    const listed = names.slice(0, MOST_NAMES).map(oneLine).filter(Boolean).join('; ') + (names.length > MOST_NAMES ? '; …' : '');
    lines.push(sentence(namesLine ? namesLine(names.length, listed) : listed));
  } else if (nothing) {
    lines.push(sentence(oneLine(nothing)));
  }
  for (const c of choices) if (oneLine(c)) lines.push(sentence(oneLine(c)));
  return { title, content: clip(lines.filter(Boolean).join('\n'), MOST_WORDS) };
};
