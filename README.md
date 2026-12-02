# Visitor page (exhibit view)

What a visitor sees of a collection's exhibits: the page for one exhibit, Explore (every exhibit, by kind, by
place or by searching), panels for a home page, and the settings screens that decide how exhibits are shown.

Exhibits themselves (name, pictures, kind, details, status) are managed in Core Exhibits
(`C:\code\smartlinks-core-exhibits`). This app only shows them. Long stories, timelines and games are other
apps and are not part of it.

Version 0.2.0 (2026-12-02). Code is on GitHub: `Prove-Anything/smartlinks-app-exhibit-view`, branch `main`.
**In Forge since 2026-12-02** (imported by hand under the id `smartlinks-app-exhibit-view`; 0.1.1, the first
version, was released to beta from there). **0.2.0 has not been released from Forge.**

## What it does

**One exhibit's page** (`index.html`, and the embedded `PublicContainer`)

- Main picture and the other pictures to tap through, the name, the short description.
- The details of the exhibit's kind: it walks the kind's field list and reads
  `product.data.exhibit.details[field.key]`. Empty details are skipped. A detail marked `private` is never
  shown, even if a value for it is present.
- Values are drawn by field type: number, date (a real calendar date is written out; "c. 1889" is left as
  typed), yes/no, long text, link (http/https only, opens in a new tab), anything else as plain text.
- A quiet line when it is not on show ("Not on show at the moment", "…away on loan", "No longer on show").
  Where it is and why are never shown.
- Any kind works, including a business's own: nothing is written per kind.
- An exhibit with no kind, and a product that is not an exhibit, get a plain page (pictures, name,
  description), not an error.
- Loading, "couldn't find this page" and "didn't load, try again" states. English, French and German.
- Two buttons, shown only where the host can do what they ask (see "Named links"): **Find where it is**, and
  **See more like this** (back to Explore, narrowed to the exhibit's kind; "Explore everything" for an exhibit
  with no kind).

**Explore** (added in 0.2.0: path `/explore`, or the app opened with a collection and no exhibit)

- Every exhibit in the collection (products with schemaType `exhibit`), as cards that follow each kind's
  display settings (kind line, the details at the top).
- **By kind:** one button per kind that has something on show, named from the kinds list (the
  `exhibit-kind` facet), never a raw key.
- **By place:** the public places (containers with containerType `place`), floors with their rooms under
  them. Opening a place shows what is in it and in the places inside it. Shown only when the collection has
  places.
- **Search** by name, description, kind or public detail. Accents and capitals don't matter; every word must
  match.
- **Not on show is left out.** An exhibit whose `statusKind` is not `on_show` is not in the by-kind or
  by-place lists, and its kind is not offered if nothing else of that kind is on show. Search does find it,
  marked "Not on show".
- Opened with `kind`, it starts narrowed to that kind; with `place`, on that place; `link` (the name it was
  asked for) with value `place` and no place opens the list of places.
- Nothing fails hard: an empty kind, an empty place, a place that isn't there (or isn't public) and a search
  with no result each say so in a line, with a way on.

**Panels for a home page** (added in 0.2.0: the widgets bundle)

- `ExploreByKind`: a strip of the kinds that have something on show, plus "Everything". Tapping one opens
  Explore narrowed to it. Compact size is a row of pills.
- `ExhibitsOnShow`: a few exhibits that are on show (pictures first), as a row to swipe through, ending in
  "See all". Its settings: `kind` (only one kind) and `count` (1 to 12; otherwise 4, 6 or 10 by size).
- A panel with nothing to show, or nowhere to send the visitor, shows nothing at all (no empty box, no error).
- "In this room" is **not built**: it needs a platform piece that doesn't exist yet.

**Settings** (`admin.html`)

- For the whole collection: picture first or words first, show the other pictures, show the kind above the
  name, show the business's own number.
- Kind by kind: where each detail goes (at the top, in the list, not shown; up to 4 at the top), and
  optionally its own layout.
- For one exhibit (opened with a `productId`, as Core Exhibits does under "Content and display"): the usual
  way for its kind, or its own way.
- A live preview beside every screen, drawn by the same component as the visitor's page.

Saved as this app's own config. Collection: `{ defaults, kinds: { [kindKey]: choices } }`. Exhibit:
`{ display: choices }`. The nearest wins, choice by choice: exhibit, then kind, then defaults, then built in
(picture first, first two public details at the top). See `public/ai-guide.md`.

## Named links (added in 0.2.0)

Portal lets the pieces of a site open each other by name, without knowing each other
(portal-framework `docs/visitor-links.md`). This app's side of it:

- **It answers `browse` and `place`.** The manifest's `linkable` entry for Explore carries
  `"answers": ["browse", "place"]`, so `links.open('browse', { kind })` or `links.open('place', { place })`
  from anywhere on the site lands on Explore.
- **It asks for `where`, `browse` and `item`.** "Find where it is" calls
  `links.open('where', { product })` and is shown only when `links.canOpen('where')` and the exhibit is on
  show. A place in Explore has "Find it on the map" on the same rule, with `{ place }`. The way back to Explore
  is `links.open('browse', { kind })`. A card in a panel opens its exhibit with `links.open('item', { product })`.
- **It never names another app's id or path.**
- **With no `links` prop** (an older host) the exhibit page shows neither button, "Explore by kind" shows
  nothing, and "On show" opens an exhibit the ordinary way (`onNavigate({ productId })`) with no "See all".
- The app's own page (`index.html`) is its own host: it answers `item`, `browse` and `place` itself, and
  never `where`.

`links` and `answers` are not in the SDK's types yet, so they are typed here (`src/lib/host.ts`).

## Where things are

| | |
| --- | --- |
| `src/lib/exhibit.ts` | reading Core Exhibits' data (the contract is in one place) |
| `src/lib/display.ts` | this app's settings and how they resolve |
| `src/lib/format.ts` | how a value is drawn, by field type |
| `src/lib/host.ts` | the host's `links` prop, typed locally, and safe ways to ask it |
| `src/lib/explore.ts`, `src/hooks/useExplore.ts` | Explore's reading, searching and places |
| `src/components/exhibit/` | the exhibit page (`ExhibitView`, `Pictures`), the cards and the quiet messages |
| `src/pages/ExhibitPage.tsx`, `src/hooks/useExhibitPage.ts` | one exhibit's page and its loading |
| `src/pages/ExplorePage.tsx`, `src/pages/VisitorRoutes.tsx` | Explore, and which screen an address opens |
| `src/widgets/` | the home-page panels, with their own scoped stylesheet |
| `src/pages/admin/`, `src/components/admin/`, `src/hooks/useDisplayAdmin.ts` | the settings screens |
| `src/containers/` | the embedded screens, with their own scoped stylesheet |
| `src/embedded.css` | what both scoped stylesheets start from |
| `harness.html`, `src/dev/harness.tsx` | a pretend Portal for local checking (dev server only, never built) |
| `scripts/stand-in-api.mjs` | a local stand-in for the SmartLinks API, with demo exhibits and places |

## Run it locally

```
npm install
npm run stand-in     # stand-in API on http://127.0.0.1:5319 (in memory: a restart resets it)
npm run dev -- --port 5318
```

`.env.development.local` (not committed) points the app at the stand-in:
`VITE_API_BASE=http://127.0.0.1:5319/api/v1`. Without it the app talks to the live API.

- One exhibit: `http://127.0.0.1:5318/index.html#/?collectionId=demo-museum&productId=<id>`
- Explore: `http://127.0.0.1:5318/index.html#/explore?collectionId=demo-museum` (add `&kind=artwork`,
  `&place=room-sea`)
- Settings: `http://127.0.0.1:5318/admin.html#/?collectionId=demo-museum` (add `&productId=<id>` for one
  exhibit)
- The pretend Portal: `http://127.0.0.1:5318/harness.html`. Its bar switches the host being pretended (an
  older one with no `links`, one that only browses, one with a map that answers `where`), opens the home page
  with the panels, an exhibit or Explore, and lists everything the app asked of it. To start somewhere:
  `?links=none|browse|map`, `&open=explore|exhibit|collection`, `&kind=`, `&place=`, `&link=`, `&productId=`.

Demo exhibits: `starry-night` (artwork, 3 pictures), `keeper`, `storm` (artworks), `ammonite`, `skull`
(fossils), `rex` (fossil, in care, one empty detail), `clipper` (a business's own kind with every field type
and a private value that must not show), `tug` (same kind, no picture), `crate` (no kind), `vase` (on loan),
`mug` (not an exhibit), `broken` (always fails), anything else (not found). There is also a kind with nothing
in it (`instrument`).

Demo places: `floor-0` Ground floor with `room-sea` Sea Gallery and `room-fossil` Fossil Hall; `floor-1`
Upper floor with `room-corridor` Long Corridor (empty); `store-2` (not public, holds `rex`); `pallet-9` (not a
place); `room-broken` (its contents always fail).

`npm run build` builds both pages, the panels and the embedded screens, and runs `smartlinks-doctor`.

## Checked (2026-12-02)

- `npm run build`: passes, `smartlinks-doctor` OK with no warnings. Type-check clean. The two built
  stylesheets carry the classes the screens and panels use, every rule scoped to the app's wrapper.
- In a browser against the stand-in API, phone width (and a wide look at Explore):
  - **Explore on the app's own page:** only on-show exhibits listed; each kind; a kind with nothing and a kind
    that doesn't exist ("Nothing of this kind is on show at the moment"); search by name, by detail, with
    accents, with no result, and finding one not on show; the places list; a room, a floor with its rooms, an
    empty room; a place that isn't public and one that doesn't exist ("We couldn't find that place"); every
    opening address (`kind`, `place`, `link`).
  - **The exhibit page's buttons:** with no `links` prop, neither; with a host that browses, "See more like
    this" only, which lands on Explore narrowed to the kind; with a pretend map answering `where`, "Find where
    it is" too, and the map was asked about `{ product }`; not shown for an exhibit that isn't on show.
  - **The panels:** with no `links`, "Explore by kind" shows nothing and "On show" opens an exhibit through
    `onNavigate`; with `links`, each kind opens Explore narrowed to it, "See all" keeps the panel's kind, a
    card asks for `item`; the panel for an empty kind shows nothing; standard and compact sizes.
  - **A place's "Find it on the map":** shown only with the pretend map, which was asked about `{ place }`.
- From the first version: every demo exhibit on the exhibit page (phone width, wide, dark); the three
  settings screens, saving at each level and seeing the visitor's page follow; the 4-at-the-top limit; a save
  that fails (keeps the changes, offers "Try again") and then works.

## Still open

1. **0.2.0 is not released.** It is on `main`; releasing it is done in Forge. To appear under "Content and
   display" in Core Exhibits the app must be installed with the product-level flag on; that is set when it is
   published, not in the manifest.
   **The app's id:** `exhibit-view` was the id agreed on 2026-12-02, but the Forge import gave it the
   repository's name, `smartlinks-app-exhibit-view`, and wrote that into the manifest and the code. This
   version keeps Forge's id. If `exhibit-view` is still wanted, it is a rename in Forge while the app is
   unreleased beyond beta.
   **A fault in the 0.1.1 beta:** that rename also changed the embedded page's wrapper class, but not the
   stylesheet that is scoped to it, so the embedded exhibit page in 0.1.1 has lost its styling. Fixed here:
   the wrapper class is `exhibit-view` again (it is a stylesheet class, not the app's id) and must stay the
   scope the two `vite.config.*` files give the stylesheets.
2. **Not run for real yet:** inside the real Portal or Hub (only the pretend one, which runs the source with
   the dev stylesheet, not the built bundles); against a real collection with sign-in; framed inside Core
   Exhibits. Only the stand-in API so far. The first real run should check that Portal passes `links` and the
   link's params the way the pretend one does.
3. **Wording: "By place".** The brief said "by room"; "place" was used because a venue's places are also
   floors, gardens and enclosures. It is one line in each of `src/i18n/locales/*.json` to change.
4. **Explore reads at most 600 exhibits** (three requests of 200) and filters them on the phone; past that it
   says there is more than the page shows and points to search. A bigger collection needs
   paging on the server by kind and by place.
5. **Hidden places are kept out by this app**, not by the platform: a place opens only if it is in the public
   list of places. The platform's public "what is in this container" call does not itself check that the
   container is public.
6. Cards follow each kind's display settings, not one exhibit's own settings (those apply on its page).
7. **Status wording relies on `statusKind`.** A missing `statusKind` is treated as on show.
8. Not built: "In this room" (waiting on the platform); a larger view of a picture; a link from the settings
   to the live visitor's page; a wide-screen preview (phone width only); settings for Explore or the panels
   beyond the panel's own two.
9. Settings screens are English only. Kind names, detail labels and place names are shown as they were saved
   (not translated).
10. `npm run lint` reports 7 errors, all in files copied unchanged from the starter (`useDarkMode`,
    `useSmartLinksTheme`, `types/smartlinks`). The files written for this app are clean.
