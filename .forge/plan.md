# Plan

## Open
- [ ] Translate rich details (timeline, quote, facts, compare) and the exhibit hero/picture captions; confirm translations.resolve against a real collection in a second language.
- [ ] Key the admin/settings screens' words (src/pages/admin, src/components/admin) in public/i18n/en.json.
- [ ] PublicContainer renders its own MemoryRouter; the checker flags it (host already provides one). Review.
- [ ] Explore reads at most 600 exhibits (no server paging) — README open item 4.
- [ ] Place visibility is enforced by this app, not the platform — README item 5.
- [ ] "In this room" not built — README item 8.
- [ ] Icon fallback to the kind's icon never seen working — README item 10.
- [ ] Right-to-left: 38 physical left/right classes in 11 files (use ms-/me-/ps-/pe-/text-start).
- [ ] 0.2.0–0.6.0 not yet released from Forge.

## Done
- [x] Own LanguageContext and src/i18n/locales removed; words moved to public/i18n/{en,fr,de}.json and read with the SDK i18n helper.
