#!/usr/bin/env node
// =============================================================================
// A stand-in SmartLinks API for checking this app in a browser with no account and no network.
//
//   npm run stand-in                      (port 5319, or PORT=…)
//   VITE_API_BASE=http://127.0.0.1:5319/api/v1  in .env.development.local, then  npm run dev
//
// It answers only the routes this app calls, and copies their rules as far as they matter here:
//   - a public product read never carries `admin`;
//   - a config nobody has saved answers 404;
//   - saving a config replaces it whole.
// Everything is kept in memory: restart it to get the sample collection back.
//
// The sample collection ("demo-museum") has artworks, fossils (one off show), exhibits of a kind the
// business made itself, an exhibit with no kind, an exhibit away on loan, a kind with nothing in it,
// two viewpoints that list points of interest (and a walk that lists three stops) and
// a gift-shop product that is not an exhibit. It also has places: two floors, three rooms (one empty)
// and a store room the public is not shown. Its pictures are drawn here as SVG, so nothing is fetched
// from anywhere.
//
// Zero dependencies: Node built-ins only.
// =============================================================================
import { createServer } from 'node:http';

const PORT = Number(process.env.PORT || 5319);
const COLLECTION = 'demo-museum';

// --- Pictures ----------------------------------------------------------------------------------------

/** A simple abstract picture: enough to tell pictures apart and to test tall, wide and square shapes. */
function picture(seed, w, h) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const hue = Math.floor(rnd() * 360);
  const shapes = [];
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(rnd() * w), y = Math.floor(rnd() * h), r = Math.floor((0.08 + rnd() * 0.22) * Math.min(w, h));
    const fill = `hsl(${(hue + i * 37) % 360} ${45 + Math.floor(rnd() * 30)}% ${35 + Math.floor(rnd() * 35)}%)`;
    shapes.push(i % 3 === 0
      ? `<rect x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 1.4}" fill="${fill}" opacity="0.85" transform="rotate(${Math.floor(rnd() * 60 - 30)} ${x} ${y})"/>`
      : `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="0.8"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
    `<rect width="${w}" height="${h}" fill="hsl(${hue} 30% 18%)"/>${shapes.join('')}</svg>`;
}
const PICTURES = {
  'night-1': ['night-1', 1200, 950], 'night-2': ['night-2', 900, 1200], 'night-3': ['night-3', 1200, 800],
  'rex-1': ['rex-1', 1400, 800], 'rex-2': ['rex-2', 1000, 1000],
  'clipper-1': ['clipper-1', 1200, 900], 'clipper-2': ['clipper-2', 1200, 900], 'clipper-3': ['clipper-3', 800, 1100], 'clipper-4': ['clipper-4', 1200, 700],
  'crate-1': ['crate-1', 1000, 1000],
  'vase-1': ['vase-1', 800, 1100],
  'mug-1': ['mug-1', 1000, 1000], 'mug-2': ['mug-2', 1000, 1000],
};
const sizeOf = (name) => PICTURES[name] ?? [name, 1000, 1000];
const snd = (name) => ({ id: `asset-${name}`, url: `http://127.0.0.1:${PORT}/sounds/${name}.wav`, thumbnail: '' });
/** Two seconds of a quiet tone, as a WAV file: something for an audio guide to play. */
function tone() {
  const rate = 8000, n = rate * 2;
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.sin((i / rate) * 2 * Math.PI * 330) * 6000 * Math.min(1, (n - i) / 2000)), 44 + i * 2);
  return wav;
}
const img = (name) => ({ id: `asset-${name}`, url: `http://127.0.0.1:${PORT}/pictures/${name}.svg`, thumbnail: `http://127.0.0.1:${PORT}/pictures/${name}.svg` });

// --- The sample collection ---------------------------------------------------------------------------

const f = (key, label, type = 'text', extra = {}) => ({ key, label, type, ...extra });

/** Core Exhibits' settings (data id `exhibits`): each kind's fields, and the business's word for its exhibits. */
const exhibitsConfig = {
  wording: { one: 'exhibit', many: 'exhibits' },
  kinds: {
    artwork: {
      icon: 'palette',
      fields: [
        f('artist', 'Artist'), f('dateMade', 'Date made'), f('medium', 'Medium'), f('dimensions', 'Dimensions'),
        f('movement', 'Style or movement'), f('creditLine', 'Credit line'),
        f('acquired', 'How it was acquired', 'longtext', { private: true }), f('valuation', 'Valuation', 'text', { private: true }),
        // The richer kinds of detail: each is a section of the page, not a line among the details.
        f('quote', 'In the artist’s words', 'quote'), f('audioGuide', 'Audio guide', 'audio'),
        f('conservation', 'Conservation history', 'timeline', { private: true }),
      ],
    },
    specimen: {
      icon: 'bone',
      fields: [
        f('species', 'Scientific name'), f('commonName', 'Common name'), f('period', 'Period'), f('age', 'Age'),
        f('foundAt', 'Where it was found'), f('discovered', 'When it was found'), f('completeness', 'How complete it is'),
        f('acquired', 'How it was acquired', 'longtext', { private: true }),
        f('didYouKnow', 'Did you know?', 'facts'),
      ],
    },
    // A kind this business made itself, with every field type.
    'ship-model': {
      icon: 'shapes',
      fields: [
        f('ship', 'The ship'), f('scale', 'Scale'), f('builtBy', 'Model built by'),
        f('masts', 'Masts', 'number'), f('finished', 'Finished on', 'date'),
        f('rig', 'Rig', 'choice', { options: ['Full-rigged ship', 'Barque', 'Schooner'] }),
        f('story', 'About the model', 'longtext'), f('more', 'Read more', 'link'),
        f('insuredFor', 'Insured for', 'text', { private: true }),
      ],
    },
    instrument: { icon: 'music', fields: [f('maker', 'Maker'), f('dateMade', 'Date made')] },
    // Core Exhibits' two ready-made kinds for "one stop, several things it points at".
    viewpoint: {
      icon: 'binoculars',
      listHeading: 'What you can see',
      fields: [
        f('facing', 'Facing', 'choice', { options: ['North', 'East', 'South', 'West', 'All round'] }),
        f('level', 'Floor or height'),
      ],
    },
    'point-of-interest': {
      icon: 'map-pin',
      fields: [
        f('whatItIs', 'What it is'), f('built', 'Built or dates from'), f('height', 'Height'), f('distance', 'How far away'),
        f('latitude', 'Latitude', 'number'), f('longitude', 'Longitude', 'number'),
        f('story', 'Its story', 'timeline'), f('thenAndNow', 'Then and now', 'compare'),
      ],
    },
  },
};

const kindFacet = {
  key: 'exhibit-kind', name: 'Exhibit kind', cardinality: 'single',
  values: [
    { key: 'artwork', name: 'Artwork', icon: 'palette' },
    { key: 'specimen', name: 'Fossil or specimen', icon: 'bone' },
    { key: 'ship-model', name: 'Ship model', icon: 'shapes' },
    // A kind with nothing in it yet.
    { key: 'instrument', name: 'Instrument', icon: 'music' },
    { key: 'viewpoint', name: 'Viewpoint', icon: 'binoculars' },
    { key: 'point-of-interest', name: 'Point of interest', icon: 'map-pin' },
  ],
};

const product = (id, name, rest) => ({ id, collectionId: COLLECTION, name, status: 'active', ...rest });

const products = new Map([
  product('starry-night', 'Night over the harbour', {
    schemaType: 'exhibit',
    description: 'Painted from the artist’s window over three nights in June. The harbour lights were added last, from memory.',
    heroImage: img('night-1'), additionalImages: [img('night-2'), img('night-3')],
    facets: { 'exhibit-kind': ['artwork'], theme: ['sea'] },
    data: {
      oneOfAKind: true,
      exhibit: {
        ref: 'A.1931.14', status: 'on_show', statusKind: 'on_show',
        details: {
          artist: 'Ines Okafor', dateMade: 'c. 1889', medium: 'Oil on canvas', dimensions: '73.7 × 92.1 cm',
          movement: 'Post-Impressionism', creditLine: 'Gift of the Harbour Trust, 1931',
          quote: { text: 'I painted the lights last, when I could no longer see them.', by: 'Ines Okafor', role: 'in a letter to her sister, 1889' },
          audioGuide: {
            file: snd('night-guide'),
            transcript: 'Stand a little to the left. The harbour wall runs right across the canvas, and every lamp along it is a single touch of yellow.\nThe sky took three nights. The lamps took ten minutes.',
          },
          // A value that should not be here: the field is private, so the page must still leave it out.
          conservation: [{ date: '2019', title: 'Glazing replaced' }],
        },
      },
    },
    admin: { exhibit: { details: { acquired: 'Bequest, 1931.', valuation: '£2.4m (2024)' }, notes: 'Glazing replaced 2019.' } },
  }),
  product('rex', 'Tyrannosaurus rex skeleton', {
    schemaType: 'exhibit',
    description: 'One of the most complete skeletons of its kind. It is off show while the tail is remounted.',
    heroImage: img('rex-1'), additionalImages: [img('rex-2')],
    facets: { 'exhibit-kind': ['specimen'] },
    data: {
      oneOfAKind: true,
      exhibit: {
        ref: 'NH-0042', status: 'conservation', statusKind: 'in_care',
        details: {
          species: 'Tyrannosaurus rex', commonName: 'T. rex', period: 'Late Cretaceous', age: 'About 68 million years old',
          foundAt: 'Hell Creek Formation, Montana', discovered: '1990', completeness: '', // left empty on purpose: not shown
          didYouKnow: ['Its bite was strong enough to crush bone.', 'It could not run: it walked, quickly.', '   ', 'Its arms were short, but each could lift about 180 kilograms.'],
        },
      },
    },
    admin: { exhibit: { details: { acquired: 'Purchased at auction.' } } },
  }),
  product('clipper', 'Model of the clipper Aurora', {
    schemaType: 'exhibit',
    description: 'A working model made for the shipyard’s own boardroom.',
    heroImage: img('clipper-1'), additionalImages: [img('clipper-2'), img('clipper-3'), img('clipper-4')],
    facets: { 'exhibit-kind': ['ship-model'] },
    data: {
      oneOfAKind: true,
      exhibit: {
        status: 'on_show', statusKind: 'on_show',
        details: {
          ship: 'Aurora (1869)', scale: '1:48', builtBy: 'J. Whitlow & Sons', masts: 3, finished: '1871-05-04',
          rig: 'Full-rigged ship', story: 'Every plank was cut from offcuts of the real ship.\nThe sails are the original linen.',
          more: 'https://www.example.org/aurora',
          // A value that should not be here: the field is marked private, so the page must still leave it out.
          insuredFor: '£85,000',
        },
      },
    },
  }),
  // An exhibit with no kind: no facet value, no details.
  product('crate', 'The unopened crate', {
    schemaType: 'exhibit',
    description: 'Found in the cellar in 1974 and never opened. Nobody knows what is inside.',
    heroImage: img('crate-1'), additionalImages: [],
    facets: {},
    data: { oneOfAKind: true, exhibit: { ref: 'X-1', status: 'on_show', statusKind: 'on_show' } },
  }),
  product('vase', 'Blue glass vase', {
    schemaType: 'exhibit',
    description: 'Blown in one piece, with a pontil mark left rough on the base.',
    heroImage: img('vase-1'),
    facets: { 'exhibit-kind': ['artwork'] },
    data: { oneOfAKind: true, exhibit: { status: 'on_loan', statusKind: 'on_loan', details: { artist: 'Unknown maker', dateMade: '1920s', medium: 'Blown glass' } } },
  }),
  product('keeper', 'Portrait of a lighthouse keeper', {
    schemaType: 'exhibit',
    description: 'The keeper sat for this in his own lamp room, over one winter.',
    heroImage: img('keeper-1'),
    facets: { 'exhibit-kind': ['artwork'] },
    data: { oneOfAKind: true, exhibit: { ref: 'A.1950.2', statusKind: 'on_show', details: { artist: 'Tomas Reyes', dateMade: '1902', medium: 'Oil on board' } } },
  }),
  product('storm', 'Storm study', {
    schemaType: 'exhibit',
    description: 'A quick sketch in chalk, made on the sea wall during the gale of 1911.',
    heroImage: img('storm-1'),
    facets: { 'exhibit-kind': ['artwork'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', details: { artist: 'Ines Okafor', dateMade: '1911', medium: 'Chalk on paper' } } },
  }),
  product('ammonite', 'Giant ammonite', {
    schemaType: 'exhibit',
    description: 'Nearly a metre across, found by a schoolgirl on the beach below the cliffs.',
    heroImage: img('ammonite-1'),
    facets: { 'exhibit-kind': ['specimen'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', details: { species: 'Titanites giganteus', commonName: 'Giant ammonite', period: 'Late Jurassic' } } },
  }),
  product('skull', 'Ichthyosaur skull', {
    schemaType: 'exhibit',
    description: 'The eye socket is as wide as a dinner plate.',
    heroImage: img('skull-1'),
    facets: { 'exhibit-kind': ['specimen'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', details: { species: 'Temnodontosaurus platyodon', period: 'Early Jurassic' } } },
  }),
  // No picture at all.
  product('tug', 'Model of the tug Brigit', {
    schemaType: 'exhibit',
    description: 'Built by the tug’s own engineer in his retirement.',
    facets: { 'exhibit-kind': ['ship-model'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', details: { ship: 'Brigit (1934)', scale: '1:24' } } },
  }),
  // An exhibit that lists others: a viewpoint and what you can see from it. Its list holds, in order,
  // points of interest with an icon, with a picture, with both and with neither, one that is not on show
  // and one that no longer exists (both must be left out).
  product('view-east', 'East view', {
    schemaType: 'exhibit',
    description: 'From the lamp room you look straight down the estuary. On a clear day you can see the hills beyond the far shore.',
    heroImage: img('view-east-1'),
    facets: { 'exhibit-kind': ['viewpoint'] },
    data: {
      oneOfAKind: true,
      exhibit: {
        statusKind: 'on_show', icon: 'fa-light fa-binoculars',
        details: { facing: 'East', level: 'The lamp room, 41 metres up' },
        includes: ['spire', 'harbour-bridge', 'river', 'dome', 'old-fort', 'no-longer-here', 'wharf', 'hill'],
        includeNotes: { spire: 'About 2 miles east, on the far shore', 'harbour-bridge': 'Just below you, to the right', river: '   ', 'no-longer-here': 'Gone', hill: 'On the skyline, 9 miles off' },
      },
    },
  }),
  // The same landmark is seen from two viewpoints.
  product('view-west', 'West view', {
    schemaType: 'exhibit',
    description: 'Inland, over the rooftops of the old town.',
    facets: { 'exhibit-kind': ['viewpoint'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', details: { facing: 'West' }, includes: ['spire', 'hill'] } },
  }),
  // Its list can't be read (the stand-in fails any query that asks for "always-fails").
  product('view-north', 'North view', {
    schemaType: 'exhibit',
    description: 'Out to sea.',
    facets: { 'exhibit-kind': ['viewpoint'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', details: { facing: 'North' }, includes: ['always-fails', 'spire'] } },
  }),
  // Everything it lists is away or gone: no list is shown at all.
  product('view-south', 'South view', {
    schemaType: 'exhibit',
    description: 'Closed in by the new sea wall.',
    facets: { 'exhibit-kind': ['viewpoint'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', details: { facing: 'South' }, includes: ['old-fort', 'no-longer-here'] } },
  }),
  // A list on an exhibit whose kind has no heading for one (it has no kind at all): a plain heading is used.
  product('walk', 'The harbour walk', {
    schemaType: 'exhibit',
    description: 'Three stops, about forty minutes on foot.',
    facets: {},
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', includes: ['view-east', 'clipper', 'ammonite'] } },
  }),
  product('spire', 'The Spire', {
    schemaType: 'exhibit',
    description: 'The tallest building on the far shore: seventy-two floors of glass, finished in 2012.',
    heroImage: img('spire-1'),
    facets: { 'exhibit-kind': ['point-of-interest'] },
    data: {
      oneOfAKind: true,
      exhibit: {
        statusKind: 'on_show', icon: 'fa-light fa-building',
        details: {
          whatItIs: 'A skyscraper', built: '2012', height: '310 metres', distance: '2 miles east', latitude: 51.5045, longitude: -0.0865,
          story: [
            { date: '2000', title: 'First drawn on a napkin', text: 'The architect sketched a spire of glass over lunch. The napkin is in the building’s lobby.' },
            { date: 'March 2009', title: 'Work begins' },
            { date: '2012', title: 'Opened', text: 'For a few months it was the tallest building in the country.' },
          ],
          thenAndNow: { before: { image: img('spire-then'), label: '1998' }, after: { image: img('spire-1'), label: 'Today' } },
        },
      },
    },
  }),
  product('harbour-bridge', 'Harbour Bridge', {
    schemaType: 'exhibit',
    description: 'It opens about eight hundred times a year. Watch for the lights turning red.',
    facets: { 'exhibit-kind': ['point-of-interest'] },
    data: {
      oneOfAKind: true,
      exhibit: { statusKind: 'on_show', icon: 'fa-light fa-bridge', details: { whatItIs: 'A lifting bridge', built: '1894', latitude: 51.5055, longitude: -0.0754, story: [{ date: '1894', title: 'Opened' }, { date: '1976', title: 'Steam gives way to electricity' }], thenAndNow: { before: { image: img('bridge-then') } } } },
    },
  }),
  // An icon and no position: no camera view for it.
  product('river', 'The River Wend', {
    schemaType: 'exhibit',
    description: 'Tidal for another eleven miles upstream.',
    facets: { 'exhibit-kind': ['point-of-interest'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', icon: 'fa-light fa-water', details: { whatItIs: 'A river' } } },
  }),
  // A picture and no icon.
  product('dome', 'The Old Exchange', {
    schemaType: 'exhibit',
    description: 'The green copper dome was the highest point in the town for two hundred years.',
    heroImage: img('dome-1'),
    facets: { 'exhibit-kind': ['point-of-interest'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', details: { whatItIs: 'A trading hall', built: '1720–24', latitude: 51.5134, longitude: -0.0886, story: 'not a timeline', thenAndNow: 7 } } },
  }),
  product('old-fort', 'The sea fort', {
    schemaType: 'exhibit',
    description: 'Hidden by scaffolding until the spring.',
    facets: { 'exhibit-kind': ['point-of-interest'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'in_care', icon: 'fa-light fa-chess-rook', details: { whatItIs: 'A fort' } } },
  }),
  product('wharf', 'Whitlow’s Wharf', {
    schemaType: 'exhibit',
    description: 'Where the clipper Aurora was built, and where every plank of the museum’s model came from. The long brick sheds are the old sail lofts; the crane at the end still works.',
    facets: { 'exhibit-kind': ['point-of-interest'] },
    data: {
      oneOfAKind: true,
      exhibit: { statusKind: 'on_show', icon: 'fa-light fa-anchor', details: { whatItIs: 'A shipyard', built: '1840s', distance: 'Half a mile', latitude: 51.5031, longitude: -0.0712 } },
    },
  }),
  // Neither a picture nor an icon: its kind's icon is used.
  product('hill', 'Beacon Hill', {
    schemaType: 'exhibit',
    description: 'A fire was lit here to warn of ships.',
    facets: { 'exhibit-kind': ['point-of-interest'] },
    data: { oneOfAKind: true, exhibit: { statusKind: 'on_show', details: { whatItIs: 'A hill', height: '214 metres' } } },
  }),
  // Not an exhibit: something the gift shop sells.
  product('mug', 'Museum mug', {
    schemaType: 'ownable-product',
    description: 'Stoneware mug with the museum’s lighthouse mark. Dishwasher safe.',
    heroImage: img('mug-1'), additionalImages: [img('mug-2')],
    facets: {},
    data: { price: '£12' },
  }),
].map((p) => [p.id, p]));

// Places: containers of type "place". An exhibit's single item sits in one.
const place = (id, name, rest = {}) => ({ id, collectionId: COLLECTION, containerType: 'place', name, status: 'active', metadata: {}, ...rest });
const places = [
  place('floor-0', 'Ground floor'),
  place('floor-1', 'Upper floor'),
  place('room-sea', 'Sea Gallery', { parentContainerId: 'floor-0', description: 'Paintings and models of the harbour and its ships.' }),
  place('room-fossil', 'Fossil Hall', { parentContainerId: 'floor-0' }),
  place('room-corridor', 'Long Corridor', { parentContainerId: 'floor-1' }), // nothing in it
  place('store-2', 'Store room 2', { metadata: { publicListing: false } }), // not shown to the public
  { ...place('pallet-9', 'Pallet 9'), containerType: 'pallet' }, // not a place
];
const inPlace = {
  'room-sea': ['starry-night', 'keeper', 'storm', 'clipper', 'tug', 'mug'],
  'room-fossil': ['ammonite', 'skull', 'crate'],
  'room-corridor': [],
  'store-2': ['rex'],
};
const placeItems = (id) => (inPlace[id] ?? []).map((productId, i) => ({
  id: `ci-${id}-${i}`, containerId: id, collectionId: COLLECTION, itemType: 'proof', itemId: `item-${productId}`, productId, proofId: `item-${productId}`, addedAt: '2026-11-01T10:00:00Z',
}));

/** Saved app configs: "<appId>" for the collection, "<appId>/<productId>" for one product. */
const configs = new Map([['exhibits', exhibitsConfig]]);

// --- The server --------------------------------------------------------------------------------------

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, {
    'Content-Type': type,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Cache-Control': 'no-store',
  });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const notFound = (res, what) => send(res, 404, { error: { code: 'NOT_FOUND', message: `${what} not found` } });
const readBody = (req) => new Promise((resolve) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); } });
});
const publicProduct = ({ admin, ...rest }) => rest; // eslint-disable-line no-unused-vars

/** One page of a list, as the API answers it. The cursor here is just the place to carry on from. */
function pageOf(all, limit, cursor) {
  const size = Math.max(1, Math.min(200, Number(limit) || 50));
  const from = Math.max(0, Number(cursor) || 0);
  return { items: all.slice(from, from + size), nextCursor: from + size < all.length ? String(from + size) : null, count: all.length };
}

/** The products a search matches: by type, by words in the name or description, by ids, by a facet's value. */
function matching({ q, filter: query = {} } = {}) {
  const types = Array.isArray(query?.schemaType) ? query.schemaType.map((t) => String(t).toLowerCase()) : null;
  const search = String(q ?? '').trim().toLowerCase();
  const ids = Array.isArray(query?.productIds) ? query.productIds : null;
  const facetEquals = query?.facetEquals && typeof query.facetEquals === 'object' ? Object.entries(query.facetEquals) : [];
  return [...products.values()].filter((p) =>
    (!types || types.includes(String(p.schemaType).toLowerCase())) &&
    (!ids || ids.includes(p.id)) &&
    (!search || `${p.name} ${p.description ?? ''}`.toLowerCase().includes(search)) &&
    facetEquals.every(([key, want]) => [].concat(want).some((w) => [].concat(p.facets?.[key] ?? []).includes(w))));
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = decodeURIComponent(url.pathname);
  if (req.method === 'OPTIONS') return send(res, 204, '');
  console.log(`${req.method} ${path}${url.search}`);

  if (/^\/sounds\/[\w-]+\.wav$/.test(path)) return send(res, 200, tone(), 'audio/wav');
  const pic = path.match(/^\/pictures\/([\w-]+)\.svg$/);
  if (pic) return send(res, 200, picture(...sizeOf(pic[1])), 'image/svg+xml');

  const m = path.match(/^\/api\/v1\/(public|admin)\/collection\/([^/]+)(\/.*)?$/);
  if (!m) return notFound(res, 'Route');
  const [, zone, collectionId, rest = ''] = m;
  const admin = zone === 'admin';
  if (collectionId !== COLLECTION) return notFound(res, 'Collection');

  // Products
  let r = rest.match(/^\/products\/search$/);
  if (r && req.method === 'POST') {
    const body = await readBody(req);
    // A list that can't be read, for checking what the page says then (the exhibit "view-north" lists it).
    if (Array.isArray(body?.filter?.productIds) && body.filter.productIds.includes('always-fails')) {
      return send(res, 500, { error: { code: 'SERVER_ERROR', message: 'stand-in: this list always fails' } });
    }
    const page = pageOf(matching(body), body?.limit, body?.cursor);
    return send(res, 200, { ...page, items: page.items.map((p) => (admin ? p : publicProduct(p))) });
  }
  r = rest.match(/^\/products\/([^/]+)$/);
  if (r && req.method === 'GET') {
    // "broken" always fails, to see what the page says when the product can't be read.
    if (r[1] === 'broken') return send(res, 500, { error: { code: 'SERVER_ERROR', message: 'Stand-in: this one always fails' } });
    const p = products.get(r[1]);
    return p ? send(res, 200, admin ? p : publicProduct(p)) : notFound(res, 'Product');
  }

  // The kinds facet
  r = rest.match(/^\/facets\/([^/]+)$/);
  if (r && req.method === 'GET') {
    if (r[1] !== kindFacet.key) return notFound(res, 'Facet');
    const { values, ...facet } = kindFacet;
    return send(res, 200, url.searchParams.get('includeValues') === 'true' ? { ...facet, values } : facet);
  }
  r = rest.match(/^\/facets\/([^/]+)\/values$/);
  if (r && req.method === 'GET') {
    if (r[1] !== kindFacet.key) return notFound(res, 'Facet');
    const { values, ...facet } = kindFacet;
    return send(res, 200, { facet, ...pageOf(values, url.searchParams.get('limit'), url.searchParams.get('cursor')) });
  }
  // How many products have each value, among the products a query matches.
  r = rest.match(/^\/facets\/query$/);
  if (r && req.method === 'POST') {
    const body = await readBody(req);
    const matched = matching(body);
    const counts = new Map();
    for (const p of matched) for (const v of [].concat(p.facets?.[kindFacet.key] ?? [])) counts.set(v, (counts.get(v) ?? 0) + 1);
    const { values, ...facet } = kindFacet;
    const buckets = values.filter((v) => counts.has(v.key)).map((v) => ({ facetKey: facet.key, valueKey: v.key, name: v.name, count: counts.get(v.key) }));
    return send(res, 200, { items: [{ facet, values }], nextCursor: null, buckets, meta: { matchedProducts: matched.length } });
  }
  r = rest.match(/^\/facets\/([^/]+)\/values\/([^/]+)$/);
  if (r && req.method === 'GET') {
    const item = r[1] === kindFacet.key ? kindFacet.values.find((v) => v.key === r[2]) : undefined;
    const { values, ...facet } = kindFacet; // eslint-disable-line no-unused-vars
    return item ? send(res, 200, { facet, item }) : notFound(res, 'Facet value');
  }

  // Places
  r = rest.match(/^\/containers$/);
  if (r && req.method === 'GET') {
    const type = url.searchParams.get('containerType');
    const list = places.filter((c) => (!type || c.containerType === type) && (admin || c.metadata?.publicListing !== false));
    return send(res, 200, pageOf(list, url.searchParams.get('limit'), url.searchParams.get('cursor')));
  }
  r = rest.match(/^\/containers\/([^/]+)$/);
  if (r && req.method === 'GET') {
    const c = places.find((x) => x.id === r[1]);
    return c ? send(res, 200, c) : notFound(res, 'Container');
  }
  r = rest.match(/^\/containers\/([^/]+)\/items$/);
  if (r && req.method === 'GET') {
    // "room-broken" always fails, to see what Explore says when a place can't be read.
    if (r[1] === 'room-broken') return send(res, 500, { error: { code: 'SERVER_ERROR', message: 'Stand-in: this one always fails' } });
    return places.some((x) => x.id === r[1]) ? send(res, 200, pageOf(placeItems(r[1]), url.searchParams.get('limit'), url.searchParams.get('cursor'))) : notFound(res, 'Container');
  }

  // App config: the collection's, or one product's
  r = rest.match(/^(?:\/product\/([^/]+))?\/app\/([^/]+)$/);
  if (r) {
    const key = r[1] ? `${r[2]}/${r[1]}` : r[2];
    if (req.method === 'GET') return send(res, 200, configs.get(key) ?? {});
    if (req.method === 'POST') {
      if (!admin) return send(res, 403, { error: { code: 'NOT_AUTHORIZED', message: 'Only an admin can save settings' } });
      const body = await readBody(req);
      configs.set(key, body);
      return send(res, 200, body);
    }
    if (req.method === 'DELETE') {
      if (!admin) return send(res, 403, { error: { code: 'NOT_AUTHORIZED', message: 'Only an admin can remove settings' } });
      configs.delete(key);
      return send(res, 200, { id: r[2], deleted: true });
    }
  }

  return notFound(res, 'Route');
}).listen(PORT, '127.0.0.1', () => console.log(`Stand-in SmartLinks API on http://127.0.0.1:${PORT}/api/v1  (collection "${COLLECTION}")`));
