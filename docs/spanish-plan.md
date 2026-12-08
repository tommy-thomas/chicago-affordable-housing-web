# Spanish version: plan

Status: building. Written 2026-12-07, before any Spanish text existed. No fluent person has reviewed the Spanish yet (see "Review" below).

## Decisions
- **Library:** none. A small `src/i18n/` folder: one English message file, one Spanish message file typed as the same shape (a missing or extra message is a compile error), a provider, and a `useT()` hook. About 400 messages, no dependency to keep up to date.
- **First visit:** follows the browser. A browser whose first language is Spanish opens in Spanish; anything else opens in English. An **English / Español** button in the header is always visible, and the choice is remembered in the browser (`chicago-housing-finder:language`).
- **Address stays the same in both languages.** `type=Senior`, `for=seniors`, `sort=units` and the rest keep their English keys, so a link shared by a Spanish reader opens correctly for an English reader and the other way round. The page language is not in the address.
- **Voice:** neutral Latin American Spanish, formal ("usted"), plain words. "Sitio web" wherever English says "website" (never "aplicación", "app" or "herramienta"; the same wording rule as English, tested).
- **Not translated:** the website's name (Chicago Housing Finder), property names, addresses, community areas, management companies and phone numbers (City data), place names such as "Chicago Data Portal", "OpenStreetMap", "GitHub", and the "Report a problem" and feedback text that goes to a public GitHub page (kept in English there, since the people reading it read English; the link text is Spanish).
- **Translated from our own data:** the property-type names (Multifamily, Senior, Supportive and the rest) and the "Housing for" groups, shown in Spanish but kept in English inside the address, saved data and backups.
- **Dates and numbers:** formatted for the chosen language ("29 nov 2026"). Distances stay in miles, because that is what Chicago uses.
- **Saved data:** not translated and not changed. Progress statuses are stored as ids (`waitlist`, `approved`), so a person who switches language sees the same record in the other language. Notes are whatever the person wrote.
- **Document language:** `<html lang>` follows the choice, so screen readers pick the right voice; the switch button carries its own `lang` so it is read correctly.

## Review (eligibility wording)
The property-type explanations, "Housing for" notes, "How to apply" steps and the statements that the City's list does not say who qualifies describe eligibility. A wrong word there could mislead someone, so a fluent reviewer should check them before anyone relies on them.
- Until then, every Spanish screen that shows that wording carries a short notice: the translation has not yet been checked by a person, and to confirm details with the property. It is one switch (`REVIEWED` in `src/i18n/es.ts`); setting it to true removes every notice.
- `docs/spanish-review.md` lists exactly the strings a reviewer needs to read, with the English beside the Spanish, and a place to record who reviewed them and when.

## Build order (each its own commit, tests passing after each)
1. **Foundation:** the i18n folder, provider, language choice and memory, the header switch, `<html lang>`, the header, footer, skip links, page-not-found screen and page titles. Tests for choosing and remembering the language and a rule that Spanish text never says "app" or "aplicación".
2. **Explore:** search, Near me, filters, "Housing for", property types, list, table, map, details panel, empty and error messages, "Show more", the area control, announcements to screen readers.
3. **Favorites and saved data:** favorites page, progress statuses, notes, backup export and import messages, saved-data notices, printing, the CSV headers.
4. **Information page and eligibility wording:** the Info page, glossary, "How to apply", the review notice, `docs/spanish-review.md`.
5. **Last pass:** the README and roadmap, the manifest and page description (one language, with the English kept), screen reader check in Spanish (VoiceOver has a Spanish voice), and an axe check of every screen in Spanish.

## Tests
- A rule that Spanish and English have the same messages (the compiler checks the shape; a test checks that none is empty and that messages with placeholders take the same arguments).
- A rule that Spanish text never says "app", "aplicación" or "herramienta" (except the comparison on the home-screen note).
- Each screen renders in Spanish with no English left over from our own text (property names and addresses excepted).
- axe passes on each screen in Spanish.
- Choosing, remembering and falling back (a broken or blocked browser storage must never stop the website from opening).

## Not planned
- Other languages. Adding one later is one more message file and one more entry in `LANGUAGES`.
- Translating the City's data.
- Automatic machine translation at run time. All text is written and reviewed ahead of time.
