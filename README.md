# Visitor page (exhibit view)

The page a visitor sees for one exhibit, and the settings screens that decide how it is shown.

Exhibits themselves (name, pictures, kind, details, status) are managed in Core Exhibits
(`C:\code\smartlinks-core-exhibits`). This app only shows them. Long stories, timelines and games are other
apps and are not part of it.

First version, built 2026-12-02. Code is on GitHub: `Prove-Anything/smartlinks-app-exhibit-view`, branch `main`.
**Not published and not released:** it is not in Forge and not installed for any collection.

## What it does

**Visitor's page** (`index.html`, and the embedded `PublicContainer`)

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

## Where things are

| | |
| --- | --- |
| `src/lib/exhibit.ts` | reading Core Exhibits' data (the contract is in one place) |
| `src/lib/display.ts` | this app's settings and how they resolve |
| `src/lib/format.ts` | how a value is drawn, by field type |
| `src/components/exhibit/` | the page itself (`ExhibitView`, `Pictures`) |
| `src/pages/ExhibitPage.tsx`, `src/hooks/useExhibitPage.ts` | the visitor's page and its loading |
| `src/pages/admin/`, `src/components/admin/`, `src/hooks/useDisplayAdmin.ts` | the settings screens |
| `src/containers/` | the embedded version, with its own scoped stylesheet |
| `scripts/stand-in-api.mjs` | a local stand-in for the SmartLinks API, with demo exhibits |

## Run it locally

```
npm install
npm run stand-in     # stand-in API on http://127.0.0.1:5319 (in memory: a restart resets it)
npm run dev -- --port 5318
```

`.env.development.local` (not committed) points the app at the stand-in:
`VITE_API_BASE=http://127.0.0.1:5319/api/v1`. Without it the app talks to the live API.

Visitor's page: `http://127.0.0.1:5318/index.html#/?collectionId=demo-museum&productId=<id>`
Settings: `http://127.0.0.1:5318/admin.html#/?collectionId=demo-museum` (add `&productId=<id>` for one exhibit)

Demo exhibits: `starry-night` (artwork, 3 pictures), `rex` (fossil, in care, one empty detail), `clipper`
(a business's own kind with every field type and a private value that must not show), `crate` (no kind),
`vase` (on loan), `mug` (not an exhibit), `broken` (always fails), anything else (not found).

`npm run build` builds both pages and the embedded bundle and runs `smartlinks-doctor`.

## Checked (2026-12-02)

- `npm run build`: passes, `smartlinks-doctor` OK with no warnings. Type-check clean.
- In a browser against the stand-in API: every demo exhibit above on the visitor's page (phone width, wide,
  dark); the three settings screens, saving at each level and seeing the visitor's page follow; the 4-at-the-top
  limit; a save that fails (keeps the changes, offers "Try again") and then works.

## Still open

1. **Names and ids: settled, nothing to do.** This app's name "Visitor page" and app id `exhibit-view` were
   confirmed on 2026-12-02 (they sit in `src/lib/display.ts` and `public/app.manifest.json`). What it reads
   from Core Exhibits is settled too (told by the Exhibits session,
   2026-12-02: Glenn confirmed the name and ids, and the contract in prove `server/docs/design/exhibits.md`
   stands as written): app config id `exhibits`, facet `exhibit-kind`, values under `product.data.exhibit`.
   Those sit in `src/lib/exhibit.ts`.
2. **Not registered anywhere.** To appear under "Content and display" in Core Exhibits it must be installed
   with the product-level flag on; that is set when it is published, not in the manifest.
3. **Not run for real yet:** inside the Portal or Hub as an embedded piece; against a real collection with
   sign-in; framed inside Core Exhibits. Only the stand-in API so far.
4. **Status wording relies on `statusKind`.** A missing `statusKind` is treated as on show.
5. Not built: a larger view of a picture; a link from the settings to the live visitor's page; a wide-screen
   preview (phone width only); anything when the page is opened with no exhibit (it says there is nothing to
   show yet).
6. Settings screens are English only. Kind names and detail labels are shown as Core Exhibits saved them
   (not translated).
7. `npm run lint` reports 7 errors, all in files copied unchanged from the starter (`useDarkMode`,
   `useSmartLinksTheme`, `types/smartlinks`). The files written for this app are clean.
