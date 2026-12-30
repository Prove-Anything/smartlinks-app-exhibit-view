# AI guide: Visitor page

This file is read by AI helpers alongside `app.manifest.json` and `app.admin.json`.

## What it is

The **Visitor page** is what a visitor sees of a collection's exhibits: the page for one exhibit (its pictures,
name, short description and the details of its kind), Explore (every exhibit that is on show, by kind, by
place or by searching) and panels for a home page. It also has the settings screens that decide how exhibits
are shown.

It shows facts only. It does **not** own them: an exhibit's name, pictures, kind, details and status are
managed in the Exhibits admin. Long stories, timelines and games are other pieces and are not part of this
page.

On anything a visitor or a business owner reads, call it the "visitor page" or "the exhibit's page". Never
show an id, a key or the word "app".

## What it reads (owned by Exhibits, read-only here)

| What | Where |
| --- | --- |
| Is it an exhibit? | product `schemaType === "exhibit"` |
| Its kind | first value of the product's `exhibit-kind` facet |
| The kind's list of details | public config of `exhibits`: `kinds[<kind key>].fields[]` (`key`, `label`, `type`, `private`) |
| The values | `product.data.exhibit.details[<field key>]` |
| Own reference number | `product.data.exhibit.ref` |
| Whether it is on show | `product.data.exhibit.statusKind` (`on_show`, `in_store`, `in_care`, `on_loan`, `gone`) |

Rules the page follows:

- A detail marked `private` is never shown, even if a value for it is present.
- A detail with no value is skipped.
- A kind the page has never seen works the same as a built-in one: nothing is written per kind.
- An exhibit with no kind shows its pictures, name and description.
- A product that is not an exhibit gets the same plain page, with no details and no status line.
- When `statusKind` is not `on_show` a quiet line says it is not on show (or away on loan, or no longer on
  show). Where it is and why are never shown.

## What it saves (its own settings)

Collection level, read and saved with `SL.appConfiguration.admin.getConfig` and `admin.setConfig({ collectionId, appId })`:

```json
{
  "defaults": { "layout": "picture-first", "showGallery": true, "showKind": true, "showRef": false },
  "kinds": {
    "artwork": { "featured": ["artist", "dateMade"], "hidden": ["creditLine"], "layout": "text-first" }
  }
}
```

One exhibit, the same call with `productId`:

```json
{ "display": { "layout": "text-first", "showGallery": true, "showKind": true, "showRef": true, "featured": ["artist"], "hidden": [] } }
```

How a page's look is worked out, choice by choice, nearest first:

1. the exhibit's own `display` (only when someone chose "Its own way"; `{}` means "the usual way"),
2. its kind's entry under `kinds`,
3. `defaults`,
4. built in: picture first, other pictures shown, kind shown, own number hidden, the kind's first two public
   details at the top, a position's two numbers (latitude, longitude) not shown, picture cards for a list.

### An exhibit that lists others

A viewpoint lists what you can see from it; a showcase lists its objects. The list itself
(`product.data.exhibit.includes`) and its heading (the kind's `listHeading`) are set in Exhibits. This app
draws it under the exhibit's own facts, and only decides **how**: the choice `listLayout`, saved like any
other choice (usually on the kind, for example `"kinds": { "viewpoint": { "listLayout": "icons" } }`).

| `listLayout` | On screen | What it is |
| --- | --- | --- |
| `cards` (built in) | Picture cards | its picture where it has one, otherwise its icon; its name and short description |
| `icons` | Icon cards | a small icon, its name and a line of description; good for a long list |
| `list` | A plain list | one to a row |

A listed exhibit that isn't on show, or no longer exists, is left out; with none left there is no list.
Tapping one opens that exhibit, and its page offers the way back ("Back to East view").

`featured` holds at most 4 keys. A key that is no longer in the kind's list is ignored.

## Changing settings for someone

- Use the business's calls, under `SL.appConfiguration.admin`.
- `setConfig` replaces the whole saved value. Read it first, change the one part, save it all back.
- After a save, call `SL.invalidateCache()` for that address before reading again: the SDK caches reads.
- A value that has never been saved comes back as `{}`.
- To put an exhibit back to the usual way, save `{ "display": {} }` for it.
- Use the detail's `label` when talking to people, never its `key`.

Example: "show the medium at the top for artworks".

```typescript
const current = await SL.appConfiguration.admin.getConfig({ collectionId, appId });
const artwork = current.kinds?.artwork ?? {};
await SL.appConfiguration.admin.setConfig({
  collectionId,
  appId,
  config: {
    ...current,
    kinds: { ...current.kinds, artwork: { ...artwork, featured: [...(artwork.featured ?? ['artist', 'dateMade']), 'medium'].slice(0, 4) } },
  },
});
```

Note: once `featured` is saved for a kind it is used exactly as saved, so start from what is shown now (the
kind's first two public details when nothing has been saved) rather than from an empty list.

## Screens

| Screen | Address | For |
| --- | --- | --- |
| Visitor's page | `index.html#/?collectionId=…&productId=…` | one exhibit, as a visitor sees it |
| Explore | `index.html#/explore?collectionId=…` (optional `kind`, `place`) | every exhibit that is on show, by kind, by place or by searching |
| Settings | `admin.html#/?collectionId=…` | every kind, and the list of kinds |
| One kind | `admin.html#/kinds/<kind key>?collectionId=…` | which details go where for that kind |
| One exhibit | `admin.html#/?collectionId=…&productId=…` | the usual way, or its own way |

The same screens are also built as an embedded piece (`PublicContainer` in `containers.umd.js`) for hosts that
draw them inside their own page.

### Page designs

A page is made of sections: the details at the top, the description, the buttons that lead on, the
pictures, the other details, and the exhibits it lists. On any of the three settings screens ("For every
kind", a kind's "2. Its page", one exhibit's "Its own way") a business can:

- start from a ready-made design (Plain, Fine art, Natural history, Historic object, Living things,
  Transport and engineering, Science and discovery, Photography, Viewpoint or trail), then change anything;
- choose where the picture goes: leading the page shown whole, leading it as a banner with the name on it,
  or among the sections with the words first;
- choose how the page is read: one page, one page with a jump bar, a card at a time, or folded;
- move sections up and down, switch one off, and give one a name of its own;
- give the page a colour of its own and choose its lettering.

A design never changes which details are shown: that is "1. Its details" on the kind's screen. A section
with nothing in it is not drawn. A kind's richer details are sections too
(see below).

### Richer details: a timeline, a quote, facts, an audio guide, before and after

Exhibits can hold five richer kinds of detail on an exhibit. Each one is typed in Exhibits, on the exhibit,
and shows on the visitor's page as a section under the detail's own name:

- a timeline (dated entries, in order);
- a quote and who said it;
- short facts ("did you know");
- an audio guide (a player, and "Read what it says" where the words were typed in);
- before and after (two pictures with a line to slide between them; both pictures must be there).

On a kind's settings screen they are in "Its sections" by name: move them, or switch one off. They are not
in "1. Its details", and they can't be renamed here (rename the detail in Exhibits). Without anything
chosen they come after the description. On a kind's screen the design made for it is marked "Suggested for
this kind".

An exhibit that lists others can also say something about each one ("About 2 miles east"): typed in
Exhibits on the exhibit doing the listing, shown under the name on its card.

The guide is told all of this, as words.

### What a guide is told

A site's voice or text guide learns what the visitor is looking at from the screen itself, in words. This
app supplies them on an exhibit's page (name, kind, whether it is on show, description, each detail the page
shows as "Label: value", and the list of other exhibits under its heading) and on Explore (what it is
narrowed to and the names in view). It follows the display settings: a detail set to "not shown" is not told
to the guide either, and the details "at the top" come first. Nothing kept inside the business is ever
included. There is nothing to switch on.

### Explore

Explore lists exhibits that are on show. One that is in care, on loan or withdrawn is left out of the lists
(searching still finds it, marked "Not on show"), and a kind with nothing on show is not offered. "By place"
appears only when the collection has public places. There is nothing to set up: it follows the kinds and
places the business already has, and each kind's display settings.

Explore is what opens when another part of the site asks to "browse" (optionally one kind) or to see a
"place". The exhibit's page shows "Find where it is" only when the site has something that can answer
that (a map, for instance); if it has none, the button is not there, and that is not a fault.

### Panels for a home page

| Panel | What it shows | Its settings |
| --- | --- | --- |
| Explore by kind | the kinds that have something on show; tapping one opens Explore narrowed to it | none |
| On show | a few exhibits that are on show, to swipe through | `kind` (only one kind), `count` (1 to 12) |

A panel with nothing to show does not appear at all. If a business asks why a panel is missing, check that
something of that kind is on show.

## If something looks wrong

| What you see | Why | What to do |
| --- | --- | --- |
| A detail is missing from the page | it has no value, it is marked private, or it is set to "Not shown" | check the value in Exhibits, then the kind's and the exhibit's settings |
| A change to a kind did not reach one exhibit | that exhibit is set to "Its own way" | set it back to "The usual way", or change it on its own screen |
| No details at all | the exhibit has no kind, or the product is not an exhibit | give it a kind in Exhibits |
| An exhibit is missing from another's list | it isn't on show, or it was removed | change its status in Exhibits, or take it off the list there |
| A card in a list shows its kind's icon, not its own | it has no icon of its own, or the page it is on doesn't load Font Awesome | give it an icon in Exhibits |
| No "See it in the camera view" | the exhibit has no latitude and longitude, or the site has nothing that shows a camera view | not a fault; add its position in Exhibits |
| The site's guide doesn't mention a detail | the detail is set to "not shown", is empty, or is marked private in Exhibits | show it on the kind's settings screen, or fill it in in Exhibits |
| A section is missing from the page | it is switched off, or it has nothing in it (no description, no details at the top) | switch it on under "Its sections", or fill it in in Exhibits |
| The pictures aren't in the list of sections | the picture leads the page, so it has its place already | choose "Words first" to place the pictures among the sections |
| A timeline, quote or audio guide is missing from a page | that exhibit has nothing typed in for it, or its section is switched off for the kind | fill it in on the exhibit in Exhibits, or switch the section on under "Its sections" |
| "Before and after" doesn't show | only one of the two pictures has been added | add the other picture in Exhibits |
| A richer detail isn't listed under "Its sections" | the kind doesn't have that detail, or it is marked private | add it to the kind in Exhibits, as a detail visitors can see |
| A kind didn't take the general design | the kind has a page design of its own | on the kind's screen choose "Same as every kind" |
| "Not on show at the moment" | its status in Exhibits is not "on show" | change the status in Exhibits |
