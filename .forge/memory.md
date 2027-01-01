# App memory (always loaded)

Short, always-true facts about this app. Loaded into every session automatically.
Keep under ~60 lines — one line per rule; detail goes in plan.md / decisions.md / notes.md.

## North Star
Visitor-facing exhibit view for SmartLinks collections (museums, venues, businesses): one exhibit's page, Explore (by kind / place / search), home panels, and settings screens. Exhibits are authored in Core Exhibits; this app only reads and displays them. (README.md has the full detail, v0.6.0.)

## Must always
- Wrapper class stays `exhibit-view` (the scope for containers.css / widgets.css), whatever the app id is.
- Visitor words are keys in `public/i18n/en.json` (nested), read via `src/i18n/index.ts` (`useLanguage()` -> `{ t, lang }`, SDK `i18n`). Hand-written `public/i18n/fr.json` and `de.json` are kept; the platform fills other languages.
- Settings resolve exhibit, then kind, then defaults, then built-in.

## Never
- Never write to exhibits/kinds (read-only app); never show private details or name a hidden exhibit to the guide.
- Never name another app's id or path in links (named links only: browse, place, where, item, camera).
- Ignore README steps that run `npm run build` or start dev servers; workspace rules win.

## User preferences
- (none stated yet)

## State
- Admin/settings screens are still hard-coded English (not keyed). Visitor content (exhibit names, descriptions, text details, kind names, field labels, place names) is translated live by translations.resolve in src/lib/content.ts, applied in the data hooks; rich details (timeline, quote, facts) are not yet.
- The type check flags PublicContainer's own MemoryRouter (it predates the i18n change); not touched.
- SDK 3 (2026-12-30): on exact test versions 3.0.0-alpha (next tag); lists are `{ items, nextCursor }`, use `SL.all` where everything is needed. Don't release before the owner has tested.
- Panels (widgets) take the host's accent/text/radius (styleSupport): colour rules live in src/widgets/styles.css under .ev-panel.
- The published manual is public/docs/ (listed in the manifest's docs.pages); update it in the same change as any behaviour it describes.
