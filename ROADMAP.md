# Roadmap

What has been built, what comes next, and what is deliberately left out. Order within each section is the planned order.

## Next
The plan, in order:
1. **Run the VoiceOver check** in [docs/voiceover-check.md](docs/voiceover-check.md) (Safari on a Mac, about 20 minutes: 30 steps covering the page, list, property panel, table, narrow window, zoom and contrast), then fix what it finds. The 320-pixel reflow check and text-spacing check are already done by script; automated checks (axe) already pass. This is about how it sounds and feels.
2. **Test, fix and refactor.** A pass over the code for bugs, gaps in the tests, and structure: for example `src/pages/ExplorePage.tsx` has grown into a large hub. Done as small, separate commits with no visible change unless a bug is fixed.
3. **Set up a proper domain.** Choose and buy a neutral name, connect it to the Firebase site, turn on privacy for the registration, redirect the old `web.app` address, and update `SITE_URL` in `src/data/site.ts` (used in the per-listing report links).
4. **Plan the Spanish version.** First a written plan (which text, how it is stored, who reviews the eligibility wording, how the language is chosen and remembered); then build it. The property-type explanations and "How to apply" text describe eligibility, so a fluent reviewer must approve them before they ship.

## Later, if wanted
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

**Site:** the footer says when the City's data file last changed ("City data last updated June 2, 2025"); footer with a feedback link and a per-listing "Report a problem" link; a Back to top button on the phone list; the map loads on demand to keep the first download small.
