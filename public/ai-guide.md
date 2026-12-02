# AI guide: Visitor page

This file is read by AI helpers alongside `app.manifest.json` and `app.admin.json`.

## What it is

The **Visitor page** is the page a visitor sees for one exhibit: its pictures, name, short description and
the details of its kind. It also has the settings screens that decide how that page looks.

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

Collection level, `SL.appConfiguration.getConfig/setConfig({ collectionId, appId })`:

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
   details at the top.

`featured` holds at most 4 keys. A key that is no longer in the kind's list is ignored.

## Changing settings for someone

- Always pass `admin: true`.
- `setConfig` replaces the whole saved value. Read it first, change the one part, save it all back.
- After a save, call `SL.invalidateCache()` for that address before reading again: the SDK caches reads.
- A value that has never been saved comes back as "not found". Treat that as `{}`.
- To put an exhibit back to the usual way, save `{ "display": {} }` for it.
- Use the detail's `label` when talking to people, never its `key`.

Example: "show the medium at the top for artworks".

```typescript
const current = await SL.appConfiguration.getConfig({ collectionId, appId, admin: true }).catch(() => ({}));
const artwork = current.kinds?.artwork ?? {};
await SL.appConfiguration.setConfig({
  collectionId,
  appId,
  admin: true,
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
| Settings | `admin.html#/?collectionId=…` | every kind, and the list of kinds |
| One kind | `admin.html#/kinds/<kind key>?collectionId=…` | which details go where for that kind |
| One exhibit | `admin.html#/?collectionId=…&productId=…` | the usual way, or its own way |

The same page is also built as an embedded piece (`PublicContainer` in `containers.umd.js`) for hosts that
draw it inside their own page.

## If something looks wrong

| What you see | Why | What to do |
| --- | --- | --- |
| A detail is missing from the page | it has no value, it is marked private, or it is set to "Not shown" | check the value in Exhibits, then the kind's and the exhibit's settings |
| A change to a kind did not reach one exhibit | that exhibit is set to "Its own way" | set it back to "The usual way", or change it on its own screen |
| No details at all | the exhibit has no kind, or the product is not an exhibit | give it a kind in Exhibits |
| "Not on show at the moment" | its status in Exhibits is not "on show" | change the status in Exhibits |
