# Visitor page (exhibit view)

What a visitor sees of a collection's exhibits: the page for one exhibit, Explore (every exhibit, by kind, by
place or by searching), panels for a home page, and the settings screens that decide how exhibits are shown.

Exhibits themselves (name, pictures, kind, details, status) are managed in Core Exhibits
(`C:\code\smartlinks-core-exhibits`). This app only shows them. Long stories, timelines and games are other
apps and are not part of it.

Version 0.6.0 (2026-12-02). Code is on GitHub: `Prove-Anything/smartlinks-app-exhibit-view`, branch `main`.
**In Forge since 2026-12-02** (imported by hand under the id `smartlinks-app-exhibit-view`; 0.1.1, the first
version, was released to beta from there). **0.2.0 to 0.6.0 have not been released from Forge by this work.**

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

**An exhibit that lists other exhibits** (added in 0.3.0: a viewpoint and what you can see from it, a
showcase and its objects)

- The list is `product.data.exhibit.includes` (product ids, in order). It is drawn under the exhibit's own
  facts, in the saved order, under the kind's heading (`kinds[<kind key>].listHeading` in Core Exhibits'
  settings, "What you can see"). With no heading saved it says "More to see".
- Each one shows its picture or its icon, its name and its short description. Three ways to draw them, a
  display setting of the kind (and of one exhibit): **picture cards** (the picture where it has one, otherwise
  its icon; the default), **icon cards** (a small icon, the name and a line of description, two to a row on a
  phone) and **a plain list**.
- A listed exhibit that no longer exists, or isn't on show, is left out. If none is left, there is no list and
  no heading. If the list can't be read, the page still shows, with "This list didn't load. Try again".
- Tapping one opens it through `links.open('item', { product })`; with no `links` prop, through
  `onNavigate({ productId })`; on the app's own page, its own exhibit page.
- **The way back:** the page a visitor lands on says "Back to East view" at the top when they came from that
  exhibit's list. It works through several steps (a walk, its viewpoint, what you see from it). The step is
  kept in the tab's own storage for half an hour (two product ids and a name; nothing is sent anywhere),
  because the host opens the listed exhibit and the app is mounted afresh for it.
- **The icon** is `product.data.exhibit.icon`, a Font Awesome class. The host's page loads Font Awesome
  (Portal does; this app's own pages load the same kit). Where it isn't loaded, the kind's icon is drawn
  instead, so a card is never blank. Only Font Awesome's own class names are let through.
- **See it in the camera view:** on an exhibit that has a position (`details.latitude` and
  `details.longitude`), shown only when `links.canOpen('camera')`, calling `links.open('camera', { product })`.
  Nothing answers `camera` yet, so it stays hidden until an augmented-reality piece does.
- The two position numbers are left off the page until someone chooses otherwise (they are for a map or a
  camera view to read). The kind's settings can put them back.

**Richer details, and a note on each listed exhibit** (added in 0.6.0)

Exhibits (0.2.0) can now hold five richer kinds of detail on an exhibit, and a note about each exhibit
another one lists. This app reads them (`src/lib/rich.ts`) and draws them; it still writes nothing.

- **Each richer detail is a section of the page**, under the detail's own label ("Its story", "In the
  artist's words"), not a line among the details:
  - a **timeline**: dated entries in the saved order, down a line (the date is whatever was typed);
  - a **quote**, with who said it;
  - **short facts** ("did you know"), one to a box;
  - an **audio guide**: a player (nothing is fetched until play is pressed) and, where there is one, what it
    says written out under "Read what it says";
  - **before and after**: the two pictures one over the other with a line to slide between them (drag
    anywhere on it, or use the arrow keys), each side labelled. Drawn only when both pictures are there.
- **They are sections like any other:** on a kind's settings screen (and one exhibit's) they are in "Its
  sections" by name, to move up and down and switch off. Until someone moves them they come after the
  description, in the kind's own order. They can't be renamed here: the name is the detail's label, set in
  Exhibits. The general settings (every kind) don't list them, since which there are depends on the kind.
  They are not in "1. Its details": that is for the details that sit at the top or in the list.
- **Every way of reading the page has them:** a heading on one page, a name in the jump bar, a card of
  their own, a fold of their own.
- **A value that isn't what it should be** (half a comparison, something that isn't a list where a timeline
  goes, a file address that isn't a web address) draws nothing, and nothing breaks. A detail of a type this
  app doesn't know yet shows its words as a plain line, as before. A private one is never read.
- **The note on a listed exhibit** (`data.exhibit.includeNotes`: "About 2 miles east") sits under its name
  on the card, in all three list layouts. It belongs to the exhibit doing the listing, so the same landmark
  can say something different from each viewpoint.
- **What a guide is told** has all of it: each richer detail under its name (a timeline's entries, the
  quote and who said it, the facts, that there is a recording and what it says, the two labels of a
  comparison), and each listed exhibit's note after its name. A section that is switched off is left out.
- **Search in Explore** finds an exhibit by the words in its richer details too.
- **A suggested design:** on a kind's settings screen the ready-made design made for that kind is marked
  "Suggested for this kind" (Exhibits' ready-made kinds, by key: artwork, specimen, object, animal, plant,
  machine, discovery, photograph, viewpoint, point of interest). Only a suggestion: nothing is applied
  until it is picked, and a kind a business made itself has none.

Saved the same way as before: a kind's or an exhibit's `sections` may now also hold
`{ id: "detail:<the detail's key>", off }`. Nothing saved before 0.6.0 changes.

**Page designs** (added in 0.5.0)

Until 0.5.0 every exhibit's page had one shape. Now a page is made of **sections**, and a kind (or one
exhibit, or every kind at once) chooses how they are put together. The ideas come from the older exhibit
app (`Prove-Anything/smartlinks-app-exhibit`: templates, sections, display modes, a colour and a font),
rebuilt on this app's footing: the content stays on the exhibit in Exhibits, and the design is per kind,
not one for the whole collection.

- **The sections** are what an exhibit already holds: the details at the top, the description, the buttons
  that lead on, the pictures, the other details, the exhibits it lists. Each can be moved up or down,
  switched off, and (all but the buttons and the list) given a name of the business's own ("About the work",
  "Specifications"). A section with nothing in it is never drawn.
- **How the page is read:** one page; one page with a jump bar (the sections' names at the top, a tap goes
  there); a card at a time (numbered steps, Next and Back, or a swipe); or folded (each section under its
  name, a tap opens it, the first starts open). With only one section to show, it is simply shown.
- **The picture:** leads the page shown whole (nothing cropped), leads it as a banner (across the top,
  cropped, with the kind and the name laid over it), or comes among the sections when the words lead.
- **Colour and lettering:** a colour of the page's own (nine to pick from, or any other) for its buttons,
  links and markers, on top of the site's theme and only for that page; lightened where the page is dark.
  Lettering: the site's own, classic (serif headings), modern, or friendly (rounder letters where the phone
  has them). No font is fetched.
- **Ready-made designs:** Plain, Fine art, Natural history, Historic object, Living things, Transport and
  engineering, Science and discovery, Photography, Viewpoint or trail. Picking one fills in everything above;
  any of it can then be changed. It never changes which details are shown: those belong to the kind. The
  names a design gives sections are in English, like any name a business types.
- **Where it is set:** the same controls on all three settings screens (every kind, one kind under
  "2. Its page", one exhibit under "Its own way"), with the preview beside them.
- **Nothing saved before 0.5.0 changes:** a kind with no design of its own looks exactly as it did.
- **What a guide is told** follows it: a section that is switched off is not told to the guide either. A
  section that is folded, or on a card not yet reached, still is: it is on the page.

Saved as more of the same display choices (`src/lib/display.ts`): `hero` (`whole`, `banner`), `mode`
(`scroll`, `jump`, `cards`, `fold`), `sections` (`[{ id, off }]` of `top`, `about`, `links`, `pictures`,
`details`, `listed`), `labels`, `accent` (`#rrggbb`, or empty for the site's own) and `type` (`site`,
`classic`, `modern`, `friendly`).

**What it tells a guide** (added in 0.4.0)

Portal's voice and text guide knows what a visitor is looking at only from words the screen on show gives it
(the SDK's `SL.ai.content.provide`; a framed app answers the message `smartlinks:ai-content-request`, which
the SDK does for it). The guide can't read an exhibit's own facts any other way. So both screens now say what
they show, in plain lines a guide could read aloud:

- **An exhibit's page:** its name; its kind, by name; whether it is on show (the same wording as the page);
  its short description; then each detail the page shows as "Label: value", the ones at the top first; the
  business's own number only where the page shows it. For example:
  "Night over the harbour. Kind: Artwork. On show now. Painted from the artist's window… Artist: Ines Okafor.
  Date made: c. 1889. Medium: Oil on canvas."
- **An exhibit that lists others:** the list follows, under the same heading as on the page, one line each:
  its name, its short description (cut at about 260 characters), and the one or two details its own kind puts
  at the top. For example: "What you can see: The Spire. The tallest building on the far shore… What it is:
  A skyscraper. Built or dates from: 2012." Only the ones the page shows are named (not one that is away or
  gone).
- **Explore:** what it is narrowed to ("This screen shows one kind only: Artwork", "…what is in one place:
  Sea Gallery, in Ground floor", "…what was found for “harbour”", "…everything that is on show", "…the places
  to choose from"), then the names in view with how many there are, the place's description, and what else
  the visitor could choose (the other kinds, the places). A search that finds something not on show says so
  beside its name; an empty kind, place or search says the same line the screen says.
- **What never goes in:** anything kept inside the business (`admin` is never read, and a detail marked
  private or set to "not shown" is left out, as on the page), ids, field keys, and a kind's key (a kind with
  no name here is "one kind", never its key).
- It answers from what the screen has already read, at once: the host waits well under a second. While a
  screen is still loading, or shows "couldn't find this page", it says nothing and the host goes by the
  page's visible text, as before. At most 12,000 characters, cut at a word. At most 150 names on Explore
  (then the count and "…").
- The words carry no app id: the host knows which piece is on screen and says so itself.
- In English, French and German for the framing words; names, labels and descriptions are as they were saved.
- The home-page panels say nothing of their own.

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
  optionally its own layout. A kind whose exhibits list others also has "Its list": picture cards, icon cards
  or a plain list.
- For one exhibit (opened with a `productId`, as Core Exhibits does under "Content and display"): the usual
  way for its kind, or its own way.
- A live preview beside every screen, drawn by the same component as the visitor's page.

Saved as this app's own config. Collection: `{ defaults, kinds: { [kindKey]: choices } }`. Exhibit:
`{ display: choices }`. The nearest wins, choice by choice: exhibit, then kind, then defaults, then built in
(picture first, first two public details at the top, picture cards for a list). The list's layout is the
choice `listLayout`: `cards`, `icons` or `list`. See `public/ai-guide.md`.

## Named links (added in 0.2.0)

Portal lets the pieces of a site open each other by name, without knowing each other
(portal-framework `docs/visitor-links.md`). This app's side of it:

- **It answers `browse` and `place`.** The manifest's `linkable` entry for Explore carries
  `"answers": ["browse", "place"]`, so `links.open('browse', { kind })` or `links.open('place', { place })`
  from anywhere on the site lands on Explore.
- **It asks for `where`, `browse` and `item`.** "Find where it is" calls
  `links.open('where', { product })` and is shown only when `links.canOpen('where')` and the exhibit is on
  show. A place in Explore has "Find it on the map" on the same rule, with `{ place }`. The way back to Explore
  is `links.open('browse', { kind })`. A card in a panel, and a card in an exhibit's list, opens its exhibit
  with `links.open('item', { product })`.
- **It asks for `camera`** (0.3.0): "See it in the camera view" calls `links.open('camera', { product })`, on
  an exhibit with a position, only when `links.canOpen('camera')`. `camera` is not one of the names Portal
  lists, but an app may answer a name of its own: the button appears when one declares
  `"answers": ["camera"]`.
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
| `src/lib/guideText.ts`, `src/hooks/useGuideContent.ts` | what a screen tells a guide, in words, and handing it to the SDK |
| `src/lib/templates.ts`, `src/lib/look.ts` | the ready-made designs; a page's own colour and lettering |
| `src/components/exhibit/PageSections.tsx` | the sections drawn as one page, with a jump bar, a card at a time, or folded |
| `src/components/admin/design.tsx` | the page-design controls the three settings screens share |
| `src/lib/rich.ts`, `src/components/exhibit/RichDetail.tsx` | reading the richer details and the listing notes; drawing a timeline, quote, facts, audio guide, before and after |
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
  older one with no `links`, one that only browses, one with a map that answers `where`, one that also has a
  camera view answering `camera`), opens the home page with the panels, an exhibit, a viewpoint or Explore,
  and lists everything the app asked of it. **What a guide is told** asks the screen on show the way Portal's
  guide does and prints the answer under it. To start somewhere: `?links=none|browse|map|camera`,
  `&open=explore|exhibit|collection`, `&kind=`, `&place=`, `&link=`, `&productId=`.

Demo exhibits: `starry-night` (artwork, 3 pictures), `keeper`, `storm` (artworks), `ammonite`, `skull`
(fossils), `rex` (fossil, in care, one empty detail), `clipper` (a business's own kind with every field type
and a private value that must not show), `tug` (same kind, no picture), `crate` (no kind), `vase` (on loan),
`mug` (not an exhibit), `broken` (always fails), anything else (not found). There is also a kind with nothing
in it (`instrument`).

Demo exhibits that list others: `view-east` (a viewpoint; lists six points of interest that show, one that
isn't on show and one that no longer exists), `view-west` (lists `spire` too), `view-north` (its list always
fails), `view-south` (everything it lists is away: no list), `walk` (no kind, so the plain heading; lists
`view-east`, for a way back of two steps). Points of interest: `spire` (picture and icon, position),
`harbour-bridge` (icon, position), `river` (icon, no position), `dome` (picture, no icon), `wharf` (icon, long
description), `hill` (neither picture nor icon), `old-fort` (not on show).

Demo places: `floor-0` Ground floor with `room-sea` Sea Gallery and `room-fossil` Fossil Hall; `floor-1`
Upper floor with `room-corridor` Long Corridor (empty); `store-2` (not public, holds `rex`); `pallet-9` (not a
place); `room-broken` (its contents always fail).

`npm run build` builds both pages, the panels and the embedded screens, and runs `smartlinks-doctor`.

## Checked (2026-12-02)

- `npm run build`: passes, `smartlinks-doctor` OK with no warnings. Type-check clean. The two built
  stylesheets carry the classes the screens and panels use, every rule scoped to the app's wrapper.
- In a browser against the stand-in API, phone width (and a wide look at Explore):
  - **Richer details and listing notes (0.6.0):** with samples added to the stand-in. On a phone: a point
    of interest with a timeline and a before and after (the line moved with a click and by setting the
    slider; the labels; both pictures loaded); an artwork with a quote and an audio guide (the recording
    played, "Read what it says" opened; its private timeline, wrongly saved in the public data, not shown
    anywhere); a fossil with facts (a blank one left out); one with half a comparison (no section); one with
    the wrong sort of value for both (no section, the page as before). The viewpoint's cards with their
    notes (a blank note and a note for one that is gone ignored). What a guide is told for the point of
    interest, the artwork and the viewpoint. On the settings screens: the richer details listed under
    "Its sections" and not under "1. Its details"; the suggested design marked for two kinds; a design
    picked, a richer section moved down twice and another switched off, saved, and seen on the visitor's
    page and in what the guide is told; a card at a time with the richer sections as steps. Not seen at
    work: a finger dragging the slider (a mouse only), the list and plain-list layouts with a note (cards
    only), a real picture or recording from the asset service (the stand-in makes its own).
  - **Page designs (0.5.0):** set on the settings screens and then seen on the visitor's page. A design
    picked for five kinds and saved (Viewpoint or trail, Historic object, Natural history, Transport and
    engineering, Science and discovery); the picked one is marked, and stops being marked once anything is
    changed. On a phone: a card at a time (the fossil: numbered steps, Next, Back, a step tapped directly),
    the jump bar (the artwork: a tap scrolls to that section), folded (the ship model: the first open, a
    second opened), one page with a banner and the list in the middle (the viewpoint, in the pretend host,
    with its buttons and a card tapped through to the next exhibit and back). The section controls: one
    moved up (and its "up" then greyed), one switched off, one renamed, a colour and a lettering chosen,
    saved, and seen on the page; the guide was then told the page without the section that was off. An
    exhibit with no kind and nothing saved for it looked as it did in 0.4.0, on a phone and wide. Wide:
    the picture beside the words (picture first and words first), and a banner with the words under it.
    Not seen at work: a swipe between cards (no touch in the test browser), the dark page's lighter colour,
    Science and discovery on a real page (the stand-in has no instrument; seen in the preview only).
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
  - **An exhibit's list (0.3.0), on a phone-sized screen:** the viewpoint's six cards in the saved order under
    "What you can see", with the one not on show and the one that no longer exists left out; picture cards,
    icon cards and the plain list, each chosen on the kind's settings screen, seen in its preview, saved, and
    followed by the visitor's page; a card with a picture, with an icon, with both and with neither; the plain
    heading for an exhibit whose kind has none; a list that fails ("This list didn't load. Try again") and
    one with nothing left to show (no list); a tap asking the host for `item`, or `onNavigate` with no
    `links`, or the app's own page; "Back to East view" on the page landed on, two steps deep and back
    again, and no way back on a page opened directly.
  - **What a guide is told (0.4.0):** asked through the SDK the way Portal asks a component in its own page,
    and by message of a framed page, and read for: the viewpoint with its six points of interest (the one
    not on show and the one that is gone were not named); an artwork (none of its three team-only values
    appeared); the exhibit with no kind (name, on show, description, nothing else); one not on show; an
    exhibit with no kind that lists three others of three kinds; Explore showing everything, one kind, a kind
    that doesn't exist, the places, a room, a floor, an empty room, a place that isn't public, and a search
    with results, with none and finding one not on show. No id or key in any of them. After a tap on a
    listed exhibit the answer was that exhibit's; on the home page, and on "couldn't find this page",
    nothing. French and German framing words seen.
  - **"See it in the camera view":** hidden with no `links`, with a host that browses and with the map only;
    shown with a pretend camera view answering `camera`, which was asked about `{ product }`; not shown for
    a point of interest with no position, nor for the viewpoint.
- From the first version: every demo exhibit on the exhibit page (phone width, wide, dark); the three
  settings screens, saving at each level and seeing the visitor's page follow; the 4-at-the-top limit; a save
  that fails (keeps the changes, offers "Try again") and then works.

## Still open

1. **0.2.0 to 0.6.0 are not released by this work.** 0.6.0 needs Exhibits 0.2.0 released too: that is what lets a business type the richer details. They are on `main`; releasing it is done in Forge. To appear under "Content and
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
10. **An exhibit's icon needs Font Awesome on the page.** Portal loads it, and so do this app's own pages. The
    fall-back to the kind's icon where it isn't loaded is written but was not seen at work (the kit loaded
    every time here). The icons seen were the kit's light style, as Core Exhibits saves them.
11. **The way back is remembered in the tab**, not passed by the host: `item` carries only the product. A
    visitor who opens a listed exhibit from a list, and within half an hour scans that same exhibit's own
    label in the same tab, is still offered the way back to the list.
12. **`camera` is a new name.** It is not one of the four Portal lists (`item`, `browse`, `place`, `where`),
    but Portal lets an app answer a name of its own, so the button appears as soon as an installed app
    declares `"answers": ["camera"]`. Nothing was needed from Portal, and nothing was changed there.
13. **What a guide is told was not heard from a real guide.** It was read as text, from the pretend host and
    from a framed page; Portal's guide was not run against it. A listed exhibit brings the details its
    kind's settings put at the top, not ones chosen for that one exhibit alone. A list is read only once it
    has loaded: asked in the moment before, the guide gets the exhibit without its list.
14. **Page designs:** a ready-made design sets the page, not the kind's details (Exhibits has its own kind
    starters for that; this app only points out the design that goes with a ready-made kind). Credits are
    not a kind of detail: a plain detail does that job. The jump bar doesn't stay at the top as the page
    scrolls (a host's own header could cover it). A page's own colour is not checked against the site's
    background for contrast beyond the nine offered.
15. **Richer details:** a richer detail's section can't be renamed here or hidden for every kind at once;
    its name and whether the kind has it are Exhibits'. The settings preview can't make up a recording or a
    pair of pictures, so for a kind with no real exhibit yet those two sections don't appear in it. A
    listed exhibit's card shows its note but none of its richer details. The before-and-after pictures are
    cropped to the same 4:3 box, so two pictures of different shapes won't line up exactly.
16. `npm run lint` reports 7 errors, all in files copied unchanged from the starter (`useDarkMode`,
    `useSmartLinksTheme`, `types/smartlinks`). The files written for this app are clean.
