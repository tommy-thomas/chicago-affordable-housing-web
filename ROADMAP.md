# Roadmap

What has been built, what comes next, and what is deliberately left out. Order within each section is the planned order.

## Next
1. **Small polish**, one change at a time:
   - Split `src/hooks/useFavorites.tsx` (it exports both a hook and a component) to clear the last lint warning.
2. **Screen reader and zoom pass.** A scripted run with VoiceOver (open a property, step Next and Previous, set a status, Show more, sort the table, Back to top, print), plus 200% and 400% zoom and high-contrast checks. Automated checks (axe) already pass; this is about how it sounds and feels.
3. **Spanish.** The interface can be translated by structure, but the property-type explanations and "How to apply" text describe eligibility, so they need review by a fluent speaker before they ship.

## Later, if wanted
- Installable app (PWA) so it opens like an app on a phone.
- Ask the browser to keep saved data (favorites, notes, progress) from being cleared.
- Match saved notes and progress by a second key as well as the id, which is a hash of name and address, so a City edit to a name cannot orphan them.
- Share a whole saved list, and compare two or three places side by side.
- Reminders. These need a server or notification permission, so they are skipped for now.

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

**Site:** the footer says when the City's data file last changed ("City data last updated June 2, 2025"); footer with a feedback link and a per-listing "Report a problem" link; a Back to top button on the phone list; the map loads on demand to keep the first download small.
