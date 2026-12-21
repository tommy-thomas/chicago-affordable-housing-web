# Roadmap

What has been built, what comes next, and what is deliberately left out. Order within each section is the planned order.

## Next
The plan, in order:
1. **Finish the VoiceOver check** in [docs/voiceover-check.md](docs/voiceover-check.md). The first run is saved in [docs/voiceover-results-2026-11-29.md](docs/voiceover-results-2026-11-29.md) and its findings were fixed (the favorite star, the table sort and the no-match message are now spoken). Still to do by hand: redo steps 2 and 3 with VoiceOver's cursor inside the page, re-test step 22 (the "Include my notes" checkbox), and say whether the blank rows were fine or not run. Then run the blank script again and save a second dated copy to compare.
2. **Domain: done.** `chicagohousingfinder.org` is bought, DNS is set, Firebase has issued its certificates, and the website is live there (`www` forwards to the bare name). `SITE_URL` in `src/data/site.ts` points at it (it is used in the "Report a problem" links) and the README links to it. The older `chicagoaffordablehousing.web.app` address is left as it is (decided: the website is new and nobody uses the old address, so there is no redirect or notice; it keeps working). Saved favorites, notes and progress are stored per address and do not move, so anyone with saved data uses Export and Import on the Favorites page.
3. **Test, fix and refactor.** Step 1 of the Explore page work is done: tests now cover the phone Map and List buttons, keeping the view and sorts when a filter changes, the "could not load" screen with "Try again", and a table sorted by distance with no location (the page is at 100% of lines). Step 2 is done too: the results (filtered, in the map area, in order, the table's order, and why the list is empty) are worked out by plain functions in `src/data/explore.ts`, with their own tests, and the empty state is decided once. Step 3 is done as well: reading and changing the address (view, filters, sort, table sort, map area) is in `src/data/exploreAddress.ts` as plain functions with their own tests. Step 4 is done: showing 100 rows at a time is a hook (`src/hooks/useBatches.ts`) and the keys that name a list (for the scroll position and for the batches) come from one function in `src/data/explore.ts`. Step 5 is done: closing the details and returning focus is a hook (`src/hooks/useDetails.ts`), with the rule for where closing goes in `detailsCloseTarget`. Next: split the drawing into map-and-list and table pieces, in small steps with the tests passing after each. Still open from the audit: tests for the backup export, editing and deleting notes, the offline fallback for loading data, and the filters panel.
4. **Spanish version: in progress.** The plan is in [docs/spanish-plan.md](docs/spanish-plan.md). Phase 1 is built: a small translation folder (`src/i18n/`), the language chosen from the browser and remembered, an English / Español button in the header, and the header, footer and page titles in Spanish. Phase 2 is built: the Explore screen (search, filters, list, table, map, details, counts, empty messages) is in Spanish, with the property types, "Housing for" groups and progress statuses named in Spanish while the address and saved data keep their English keys. Phase 3 is built: the Favorites page, Notes, backup and restore (including the reasons a file is refused), the printed list and the spreadsheet download are in Spanish. Phase 4 is built: the Info page, the property-type explanations, "How to apply" and the "Housing for" note are in Spanish, and every Spanish screen that describes eligibility shows a notice saying a person has not checked the translation yet. The side-by-side file for a reviewer is [docs/spanish-review.md](docs/spanish-review.md); when a fluent person has approved it, set `REVIEWED` to `true` in `src/i18n/es.ts` and the notice goes away. Phase 5 is mostly built: the README documents the languages, the manifest and page description stay in English by design, and every screen is checked with axe in Spanish. Still to do by a person: a VoiceOver check in Spanish, and a fluent reviewer for `docs/spanish-review.md` (no reviewer or tester found yet).

## Making it more useful
Ideas for people looking for housing and for people who help them (caseworkers, housing counselors), roughly in order of value. The website is best at turning the City's list into a shortlist and keeping track of calls and applications; it cannot say what is available.
1. **Try it with real users first.** Have two or three housing counselors or caseworkers use it for ten minutes each, then reorder this list.
2. **Spanish.** See the plan above; a fluent reviewer approves the eligibility wording before it ships.
3. **A "before you call" checklist for each place.** Questions to ask, documents to gather (ID, proof of income) and whether there is a waitlist; it prints with the list.
4. **A Resources page: links to the official routes for housing help.** A new page (in the navigation and the footer) for what this website cannot do: apply for a voucher, find shelter, or get legal help. Candidates to check and confirm before listing: the Chicago Housing Authority (waitlists and vouchers), 211 (help finding shelter and services), Illinois Housing Search (already linked from "How to apply"), and legal-aid and tenant-rights organizations. How it should work:
   - Only official or well-known nonprofit sites, each checked by hand when added, with a date recorded for when it was last checked. No phone numbers, hours or dollar amounts that go out of date; link to the organization's own page instead.
   - A short plain-language line for each: who it is for and what it does. Links open in a new tab, using the existing external-link component.
   - Spanish from the start, with the same "not yet reviewed" notice and a section in [docs/spanish-review.md](docs/spanish-review.md), so a reviewer reads it with the rest.
   - Wording says "website", never "app" or "tool", and says the website is not affiliated with any of these organizations.
   - Tests: every link is well formed and opens safely in a new tab, every entry has both languages, axe passes in English and Spanish, and the wording rules hold.
   - Best done after a few housing counselors have tried the website (item 1), because they will know which resources people actually ask for.
5. **A one-page printout for one place or a short list,** with address, phone, type and questions to ask, so a caseworker can hand it over without any saved data.
6. **Better data.** Federal low-income housing data has unit counts and sometimes income limits. It would need care so the website never implies that someone qualifies.
7. **A shared-computer warning and a "clear my saved data" button,** for libraries and office computers.

## Later, if wanted
- **Pages search engines can read one by one.** Today every address has a `#` in it, which search engines ignore, so they see one page. To rank for searches like "affordable senior housing Chicago" or "SRO housing Logan Square", the website would need clean addresses and pages generated at build time (one per property, per type and per community area, each with its own title and text), a full sitemap, redirects so the old `#/property/…` links still work, and separate addresses for Spanish (`/es/`) with `hreflang`. A large change; look at Google Search Console first to see what people actually search.
- Links from housing counselors, libraries, aldermen's offices and neighborhood groups. These matter more for ranking than any code change.
- Share a whole saved list, and compare two or three places side by side.
- Reminders. These need a server or notification permission, so they are skipped for now.
- Cache the app's files ahead of time (today the app saves files as they are first used, so a first visit that is offline before the map has ever loaded shows the "map could not load" message).

## Known limits
- The City dataset has no rents, bedrooms, income limits or availability. The app says so and never implies a person qualifies; the "Housing for" groups describe how the City labels a property, and the page tells people to confirm with the property.
- On windows shorter than about 800px tall the page scrolls slightly, because the filters take more room than they used to and the map and list keep a 340px minimum height.
- Printing the Favorites list is covered by tests and styles but has not been checked on paper.

## Done
**Foundation:** map with clustering and a satellite layer; search by name, address, zip, community or manager; Near me (position kept in memory only); sort, "Search this area"; type badges, units, Call button; property-type explainers and How to apply; favorites and notes saved in the browser, with export and import; Chicago Design System look; deploy to Firebase Hosting from GitHub Actions; full accessibility pass (axe, skip links, focus handling, 44px touch targets).

**Details and navigation:** property details in a side panel (a full-screen sheet on a phone); the map zooms to the open property and marks its pin, pins and list rows light up together, and Previous / Next step through the list; list position is remembered when you come back.

**Finding places:**
- "Housing for" groups in plain words beside the property-type chips.
- A desktop table view with sortable columns and CSV download.
- The map area is kept in the address, so a "Search this area" view survives a refresh and can be shared.
- Long lists show 100 rows at a time with a "Show more" button.

**Keeping track:** "My progress" for each place (Interested, Called, Applied, On a waitlist, You were approved, You were denied, Not pursuing) with a date; badges, a filter and a sort on Favorites; a printable list with an option to include notes; progress is included in backups. Everything stays in the browser.

**Empty results:** when nothing matches, the map, list and table say so, with a button to reset; an empty map area says so with a button to show everything.

**Housekeeping:** lint is clean (0 warnings); favorites code is split into a context, a provider and a hook, like the progress tracker.

**Keeping saved data safe:**
- The browser is asked to keep saved favorites, notes and progress (the Favorites page says whether it agreed).
- Saved places are followed if the City renames them (matched by address, then name, then location within about 30 metres, never guessing between two); places the City has removed are listed on the Favorites page, and their notes and progress are kept.
- Installable app: the site can be added to a phone's or computer's home screen, and opens and keeps working with a poor connection after the first visit.

**Name:** the website is called Chicago Housing Finder (header, page titles, footer, print view, install name, download file names). Saved-data names inside the browser and in backup files keep the old identifier so nothing saved is lost.

**Search engines:** a descriptive title and description, a canonical address, link-preview tags, structured data, readable text in the page before the script loads, `robots.txt` and a sitemap.

**Site:** the footer says when the City's data file last changed ("City data last updated June 2, 2025"); footer with a feedback link and a per-listing "Report a problem" link; a Back to top button on the phone list; the map loads on demand to keep the first download small.

- **Done 2026-12-19: fallback copy of the City's data.** After a visitor met "Could not load housing data" while the City's portal was down for scheduled maintenance, the website now carries a daily-refreshed copy of the data (`scripts/snapshot.mjs`) and uses it on a first visit when the portal does not answer.
