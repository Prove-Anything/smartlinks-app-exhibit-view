# Moving to SDK 3

## The passes

Do them in this order, one at a time. A pass is finished when its check passes, not before:
run `npx smartlinks-upgrade --check <pass>` (it exits 0 when nothing is left), or the type-check where it says so.

| | Pass | Left | Finished when |
|---|---|---|---|
| 1 | **Automatic changes** (`automatic`) | done | nothing is left here |
| 2 | **Calls to replace and options that went** (`replace`) | 3 | nothing is left here |
| 3 | **Lists: the new result and the standard words** (`lists`) | 5 left of 7 list calls: 3 passing an option that is gone, 5 the type-check can't see | the app type-checks, and nothing is left here |
| 4 | **One page, or all of them** (`pages`) | 1 to decide, 1 decided | nothing is left here |
| 5 | **Error codes and the SDK global** (`errors`) | 1 | nothing is left here |
| 6 | **Deletes: one answer** (`deletes`) | 0 to change, of 0 deletes | nothing is left here |
| 7 | **Calls the type-check can't see** (`untyped`) | 12 | nothing is left here |

Then build, run the SDK doctor and the app's own tests, and say which screens changed. Never release: the owner does.

## 1. Automatic changes

Made by the script:

- `src/hooks/useDisplayAdmin.ts`: 13 edits (renamed calls, moved arguments, imports, answers read the new way)
- `src/hooks/useExhibitPage.ts`: 3 edits (renamed calls, moved arguments, imports, answers read the new way)
- `src/hooks/useExplore.ts`: 10 edits (renamed calls, moved arguments, imports, answers read the new way)
- `src/hooks/useListed.ts`: 2 edits (renamed calls, moved arguments, imports, answers read the new way)
- `src/lib/content.ts`: 1 edit (renamed calls, moved arguments, imports, answers read the new way)
- `public/app.admin.json`: 1 edit (renamed calls, moved arguments, imports, answers read the new way)
- `public/app.manifest.json`: `sharedDependencies` v7 → v8

With these changes the app type-checks (`tsconfig.app.json`).

## 2. Calls to replace and options that went (3 left)

Each is a call that no longer exists, or an option a call no longer takes. Replace it as the note says.

- `src/hooks/useExhibitPage.ts:23` `appConfiguration.getConfig` → `appConfiguration.admin.getConfig`. The `admin` option went. Where these options set `admin: true`, call `appConfiguration.admin.getConfig(…)` without it; the plain `appConfiguration.getConfig(…)` is the public one.
- `src/hooks/useExplore.ts:149` `containers.list` may pass `status`. The public list is always the active containers.
- `src/hooks/useExplore.ts:149` `containers.list` may pass `ref`. The public list never filtered by ref.

## 3. Lists: the new result and the standard words (7 calls)

Each of these now returns `{ items, nextCursor, count? }`. At each place: read the list from `.items`,
a total from `.count`, "is there more" from `.nextCursor !== null`, and page with `cursor`, not `offset` or `page`.
Search is `q`, sorting is `orderBy: [{ field: 'asc' | 'desc' }]`, a date field takes `{ gte, lte }`, related things are `expand`.

**Finished when the app type-checks** (`npx tsc --noEmit -p tsconfig.app.json`), no call below still passes an option that is gone,
and none is marked **hidden from the type-check**. A call is hidden when it is reached through `any`
(`(SL as any).batch.list(…)`, `const res: any = await …`), when what goes in or comes out is cast away
(`{ … } as never`, `(await x.list(…)) as unknown as Row[]`, `(res as any).data`), or when its options can hold anything
(a `Record<string, any>`). Such a call compiles whatever it passes and whatever it does with the answer, so the type-check
passes without having looked at it. Take the cast or the `any` away (best: the type-check then does the work), or go
through the call and put `// sl-upgrade: ok <why>` on the line above.
In a JavaScript app there is no type-check to lean on: go through every call below.

### `src/hooks/useDisplayAdmin.ts`

- line 120 `products.admin.search`: was `{ items, page: { limit, offset, returned, total, hasMore, nextCursor }, meta }`; **passes `page.limit`, `page.offset`**, which is gone; **hidden from the type-check** (its arguments are cast `as never`); The nested `page` option is gone: `limit` and `cursor` go at the top level of the body. `page.total` is `count`. The standard words sit at the top of the body, beside limit and cursor: q (was query.search); orderBy: [{ updatedAt: 'desc' }] (was sort: [{ field, direction }]); createdAt / updatedAt: { gte, lte } (were query.createdAfter/Before, query.updatedAfter/Before); expand: ['facets'] (the route's expandFacets, never in the SDK type). The old names are refused by the API. orderBy fields: id, name, status, category, type, schemaType, sku, gtin, createdAt, updatedAt, sortOrder, groupKey. query.status / productIds / sku / gtin / facetEquals and includeDeleted are unchanged.

### `src/hooks/useExplore.ts`

- line 27 `products.search`: was `{ items, page: { limit, offset, returned, total, hasMore, nextCursor }, meta }`; **passes `page.limit`, `page.offset`, `query.search`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`**, which is gone; **hidden from the type-check** (its arguments are cast `as never`); The nested `page` option is gone: `limit` and `cursor` go at the top level of the body. `page.total` is `count`. The standard words sit at the top of the body, beside limit and cursor: q (was query.search); orderBy: [{ updatedAt: 'desc' }] (was sort: [{ field, direction }]); createdAt / updatedAt: { gte, lte } (were query.createdAfter/Before, query.updatedAfter/Before); expand: ['facets'] (the route's expandFacets, never in the SDK type). The old names are refused by the API. orderBy fields: id, name, status, category, type, schemaType, sku, gtin, createdAt, updatedAt, sortOrder, groupKey. query.status / productIds / sku / gtin / facetEquals and includeDeleted are unchanged.
- line 73 `facets.listValues`: was `FacetValueListResponse = { facet, items }`; **used to return everything**, now one page (pass 4); publicListValues(collectionId, facetKey, options?). A facet's values are now paged (50 at a time): follow nextCursor to get them all.
- line 127 `facets.counts`: was `FacetCountsResponse = { items, buckets, meta? }`; **hidden from the type-check** (its arguments are cast `as never`); always returned whole (no `limit` or `cursor`); A fixed set: always returned whole, with no `limit` or `cursor`.
- line 149 `containers.list`: was `PublicListContainersResponse = { containers }`; **hidden from the type-check** (its arguments are cast `as never`)
- line 178 `containers.listItems`: was `ContainerItemsResponse = { items, limit, offset }`; **used to return everything**, now one page (pass 4); publicListItems(collectionId, containerId, options?). Now paged (50 at a time): follow nextCursor.

### `src/hooks/useListed.ts`

- line 23 `products.search`: was `{ items, page: { limit, offset, returned, total, hasMore, nextCursor }, meta }`; **passes `page.limit`, `page.offset`**, which is gone; **hidden from the type-check** (its arguments are cast `as never`); The nested `page` option is gone: `limit` and `cursor` go at the top level of the body. `page.total` is `count`. The standard words sit at the top of the body, beside limit and cursor: q (was query.search); orderBy: [{ updatedAt: 'desc' }] (was sort: [{ field, direction }]); createdAt / updatedAt: { gte, lte } (were query.createdAfter/Before, query.updatedAfter/Before); expand: ['facets'] (the route's expandFacets, never in the SDK type). The old names are refused by the API. orderBy fields: id, name, status, category, type, schemaType, sku, gtin, createdAt, updatedAt, sortOrder, groupKey. query.status / productIds / sku / gtin / facetEquals and includeDeleted are unchanged.

## 4. One page, or all of them (1 to decide, 1 decided)

Each of these returned everything in SDK 2 and returns 50 now. Where the app needs every item (it filters, counts, looks one up, fills a picker): `all((cursor) => theList(…, { limit: 200, cursor }))`. Where it shows a page: pass `limit` (and `cursor` for the next). Where the first 50 really is all that is wanted, or the options come from elsewhere: put `// sl-upgrade: ok <why>` on the line above.

This is the change that breaks an app quietly: code that reads `.items` compiles and runs, and is wrong once there are more than 50.

- `src/hooks/useExplore.ts:73` `facets.listValues`

Decided:

- `src/hooks/useExplore.ts:178` `containers.listItems`: says how many

## 5. Error codes and the SDK global (1 left)

Found by search, so read each one. Where the code is right as it is, put `// sl-upgrade: ok <why>` on the line above.

- `scripts/shared-deps.mjs:22` The SDK's window global is written out here as `SL`. In a build for SDK 3 it is `SL3`: take the globals from `SHARED_DEPENDENCIES` so this can't drift.

## 6. Deletes: one answer (0 to change, of 0 deletes)

This app deletes nothing through the SDK.

## 7. Calls the type-check can't see (12 left)

The type-check is what finds a call still written the SDK 2 way. These calls reach the SDK through `any`, or cast their arguments away (`{ … } as never`), so it can't: take the `any` or the cast away, or check each by hand and mark it `// sl-upgrade: ok <why>`. One written as text (in the manifest, app.admin.json or the AI guide) is listed until it is written the SDK 3 way. (SDK 3 also refuses an SDK 2-shaped call at run time with `SdkArgumentsError`.)

- `src/AdminApp.tsx:46` `adminViews.onNavigate`: its arguments are cast `as never`
- `src/hooks/useDisplayAdmin.ts:30` `appConfiguration.admin.getConfig`: its arguments are cast `as never`
- `src/hooks/useDisplayAdmin.ts:65` `facets.admin.get`: its arguments are cast `as never`
- `src/hooks/useDisplayAdmin.ts:120` `products.admin.search`: its arguments are cast `as never`
- `src/hooks/useDisplayAdmin.ts:217` `appConfiguration.admin.setConfig`: its arguments are cast `as never`
- `src/hooks/useDisplayAdmin.ts:239` `appConfiguration.admin.setConfig`: its arguments are cast `as never`
- `src/hooks/useExhibitPage.ts:23` `appConfiguration.getConfig`: its arguments are cast `as never`
- `src/hooks/useExplore.ts:27` `products.search`: its arguments are cast `as never`
- `src/hooks/useExplore.ts:127` `facets.counts`: its arguments are cast `as never`
- `src/hooks/useExplore.ts:149` `containers.list`: its arguments are cast `as never`
- `src/hooks/useListed.ts:23` `products.search`: its arguments are cast `as never`
- `public/ai-guide.md:99` `appConfiguration.setConfig` Written as text, so no type-check sees it. It is `appConfiguration.admin.setConfig` now.

## What no script can see

Read each of these: nothing above checks them.

- **error codes.** Every error code is UPPER_SNAKE (`segments.admin.list.failed` is now `SEGMENTS_LIST_FAILED`). Find string comparisons against `errorCode`, `details.errorCode` and `details.error`. Check `error.errorCode`; never match on message text.
- **error statuses.** "Not signed in" sent as 400 by some routes is now 401. "Signed in but not allowed" sent as 401 by some routes is now 403. `isAuthError()` covers both.
- **initializeApi({ apiVersion }).** A version older than 2027-01 is ignored: SDK 3 always asks for at least its own version.
- **paging by offset.** There is no offset or page number. Page forward with `cursor`; cache keys built on offset or page must use the cursor. For a numbered pager use the standard query.
- **shared dependencies.** Built on SDK 3, a component declares shared-dependency contract v8 and gets SDK 3 from the host: as the import, as the `SL` prop and as the window global `SL3` (`SL` stays SDK 2). Keep building both formats: the host loads the UMD build of an app on SDK 3.
- **unknown list options.** A list refuses a query option it does not read (400 UNKNOWN_PARAMETER) instead of ignoring it. Watch for one options object shared by an admin call and a public call (includeDeleted, contactId, assignedTo; status, includeScheduled and includeExpired on public app records).
- **every list is one page.** A list returns 50 items unless you ask for another `limit`, and `nextCursor` says whether there are more. In SDK 2 many lists (products, variants, batches, proofs of a product, forms, templates, lots, claim sets, group members, an app's config items…) returned everything in one answer. Where the app needs them all, use `all((cursor) => x.list(…, { limit: 200, cursor }))` or follow `nextCursor`; where it shows a page, pass `limit` and `cursor`. The report marks each such call "used to return everything". The exception is a small fixed set (a page's widgets, facet definitions, config fields, a look-up by ids): always whole, no `limit` or `cursor`.
- **one word for search, sort, dates and related data.** Search text is `q` (was `search`, `query`, `query.search`). Sorting is `orderBy: [{ field: 'asc' | 'desc' }]` (was `sort`, `order`, `sortBy` + `sortOrder`). A date field takes a range, `createdAt: { gte, lte }` (was `createdFrom`/`createdTo`, `recordedAfter`/`recordedBefore`, `query.createdAfter`/`Before`, or a `'gte:…'` string). Related things are `expand: ['items']` (was `includeItems`, `expandFacets`, `includes`, `include`). The time window of a log or schedule stays `from` / `to`. The API refuses the old spellings with the word to use, and refuses a sort field or related thing the list does not have. A bare sort field used to mean descending on app records, cases, threads and bookings: say the direction.
- **memberships in server functions.** `ctx.sl.subscriptions` is `ctx.sl.memberships`, and its permissions are `sl:memberships:read` and `sl:memberships:write` (were `sl:subscriptions:*`). This is the API, whichever SDK the app uses: change the function code and the `capabilities` in the manifest together.
- **public answer types.** A public call now answers a type without the business-only fields (`Product`, `Collection`, `Proof`, `Asset`, `AppCase`/`AppThread`/`AppRecord`, `Booking`, `SettingsGroup`, and `Public<T>` for app config). The admin call answers `AdminX extends X`. Code that reads an admin-only field (`.admin`, `roles`, `orgId`, `assignedTo`, the uploader fields) from a public call stops type-checking: read it through `.admin`, or after `adminIf(isAdmin)` check it is there (`'admin' in product`). Session-dependent fields (`owner`, `contactId`, `proofId`, `authorId`) are optional on the public type.
- **products.query (src/hooks/useDisplayAdmin.ts:120).** `products.admin.query` is the standard query (`where`, `orderBy`, `select`, `count`, `groupBy`, `aggregates`, `expand`), for the business only. It was the product search, which is `products.search` now with the same arguments. The script moves each call; `products.admin.query` itself refuses a call that still passes the search's own words (`q`, `query`, `includeDeleted`, `createdAt`, `updatedAt`). A call that passes none of them (only `limit`, `cursor` or `orderBy`) still returns products, sorted by name by default and without `meta`: check each one.
- **appConfiguration.admin.getConfig (src/hooks/useDisplayAdmin.ts:30).** Where nothing has been saved it answers `{}`, as the public read does. It used to reject outside a frame (a `SyntaxError`) and answer `null` inside one. Code that took the rejection to mean "not set up yet" should check for an empty object instead.
- **Proof: userId, values, createdAt and tokenId are optional.** A tag or serial code that nobody has claimed reads as a proof without them (`claimable`, `virtual` and `transient` are true). It always did; the type now says so. Where the type-check stops, allow for it: `proof.values?.colour`, `if (proof.userId)`.
- **`Container.deletedAt`** (a field). Use `AdminContainer.deletedAt`. Only `containers.admin` calls answer it.

35 more notes left out: they are about calls and fields this app does not use.

Everything above is explained in `docs/upgrading-to-3.md` in this package.
