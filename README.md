# Chicago Housing Finder (web)

A website for browsing affordable rental housing developments in Chicago, live at https://chicagohousingfinder.org. It is a rebuild of the
[Android app](https://github.com/tommy-thomas/Chicago-Affordable-Housing) and uses the same data source: the
[City of Chicago Data Portal](https://data.cityofchicago.org/Community-Economic-Development/Affordable-Rental-Housing-Developments/s6ha-ppgi/about_data).

## Features
- **Map** of all developments (Leaflet + OpenStreetMap, with a satellite layer) with marker clustering. The map code loads on demand, so pages without a map stay light.
- **Three ways to look**: map and list together (larger screens), a sortable **table with CSV download** (larger screens), and Map / List buttons on a phone. Long lists show 100 rows at a time with a "Show more" button.
- **Search** by name, address, zip code, community area or manager. Street words match either way ("South Michigan Avenue" finds "S. Michigan Ave."). **Sort** by name, most units, fewest units, or nearest. "Search this area" limits the list to what is on the map, and the area is kept in the address.
- **Near me** sorts by distance and shows your position on the map. Your location is held in memory only: it is never saved, put in the address, or sent anywhere.
- **Filters** in plain words ("Housing for": limited income, seniors, supportive services, veterans, people with disabilities or experiencing homelessness, artists, single-room, different generations), by property type, and by community area. All of them live in the address, so a view can be shared.
- **Property details** open beside the map on a computer (a full-screen sheet on a phone). The map zooms to the property, its pin and its row light up together, and Previous / Next step through the list. Each property has a "Report a problem with this listing" link that pre-fills a public GitHub issue.
- **Plain-language explanations** of each property type, and a "How to apply" section. The City's data has no rents, bedrooms, income limits or availability, and the website says so.
- **Favorites, notes and progress** (Interested, Called, Applied, On a waitlist, You were approved, You were denied, Not pursuing, with a date), kept in your browser. There is a printable list (with an option to include notes) and a backup you can export and import. The browser is asked to keep this data, and saved places are followed if the City renames them. Nothing is sent to a server.
- **Works offline after the first visit and can be installed** on a phone or computer (web app manifest and a service worker). The City's data is cached locally, so the list still loads if the portal is unreachable.
- **English and Spanish.** The language follows the browser's first language and the choice is remembered; an English / Español button is in the header. All the text is written ahead of time (no machine translation at run time) and lives in `src/i18n/`. The City's data (names, addresses, areas) is never translated, and addresses, saved data and backup files keep the same English keys in both languages. Until a fluent person reviews the Spanish eligibility wording, Spanish screens show a notice saying so. See [Languages](#languages).
- **Accessible**: skip links, focus handling, spoken updates for changes that otherwise make no sound, 44px touch targets, light and dark themes, automated axe checks, and a VoiceOver script in [docs/voiceover-check.md](docs/voiceover-check.md).

See [ROADMAP.md](ROADMAP.md) for what has been built and what is planned next.

## Settings in the address
The address holds the settings, so a link reproduces a view (the website uses hash routing: `/#/?...`).

| Parameter | Meaning |
|---|---|
| `q` | search text |
| `type` | property type (can repeat) |
| `community` | community area (can repeat) |
| `for` | "Housing for" group, such as `seniors` (can repeat) |
| `view` | `list` (phone) or `table` (larger screens); no value means the map |
| `sort` | `name`, `units`, `units-asc` or `nearest` |
| `tsort` | table sort, `column:asc` or `column:desc` |
| `area` | map area, `south,west,north,east` |

A property is `/#/property/<id>`; the id is a hash of its name and address.

## Stack
React, TypeScript, Vite, React Router (hash routing), TanStack Query, react-leaflet, Headless UI, `idb` (IndexedDB), Vitest with Testing Library and axe-core, oxlint.
No API keys are needed.

## Development
```bash
npm install
npm run dev                  # start the dev server
npm test                     # run unit tests
npx vitest run --coverage    # with a coverage report (the coverage/ folder is not committed)
npm run lint
npm run build                # production build in dist/ (static files)
npm run preview              # serve the production build locally
```

The build uses relative paths and hash routing, so `dist/` can be hosted on any static host.

Where things are: `src/pages` (the Explore, Favorites and Info pages), `src/components`, `src/hooks`, and `src/data` (plain functions with no React: filtering, sorting, the address rules in `exploreAddress.ts`, the results in `explore.ts`, storage in `db.ts`, backups, CSV). `public/sw.js` is the service worker.

## Deployment
The website is hosted on Firebase Hosting at https://chicagohousingfinder.org (`www` forwards to it). The older `chicagoaffordablehousing.web.app` address still works. Pushes to `main` deploy to the live site and pull requests get a preview URL (`.github/workflows/firebase-hosting-*.yml`). Each workflow builds the app, then deploys `dist/` using the settings in `firebase.json` and `.firebaserc`. The deploy credentials are stored as a GitHub Actions secret, not in the repo. The service worker and the install settings are served with `no-cache` so updates arrive.

## Search engines
`index.html` carries the title, description, canonical address, link-preview tags and structured data, plus a short block of real text inside `#root` that search engines read before the script runs (React replaces it on load). `public/robots.txt` and `public/sitemap.xml` are served as real files (`firebase.json` has no catch-all rewrite). The addresses use `#`, which search engines ignore, so the sitemap lists only the home page. `src/seo.test.ts` checks all of this, including that the canonical address matches `SITE_URL` in `src/data/site.ts`. If the website's address ever changes, change it in `index.html`, `robots.txt` and `sitemap.xml` too.

## Languages
- **Messages:** `src/i18n/en.ts` is the shape; `src/i18n/es.ts` must have every message, so a missing one fails the build. Messages with numbers or names are functions. Use `const t = useT()` in a component.
- **Wording rules:** the website is a "website" in English and "sitio web" in Spanish, never "app" or "tool" (one exception: the home-screen note says it opens "como una aplicación"). Spanish uses the formal "usted".
- **Review:** `REVIEWED` in `src/i18n/es.ts` is `false` until a fluent person has read [docs/spanish-review.md](docs/spanish-review.md), which puts the English beside the Spanish and has a table to record who reviewed it and when. Setting it to `true` removes the notice everywhere. A test fails if that file falls out of step with the messages, or if a number differs between the two languages.
- **One language in the install file:** the web app manifest (`public/manifest.webmanifest`) and the page description in `index.html` stay in English, because they cannot change with the visitor's choice.
- **Search engines** see English only for now, since the language is chosen in the browser. Separate Spanish addresses are on the roadmap.
- **Checks:** every screen is checked with axe in Spanish (`src/i18n/spanishScreens.test.tsx`). A VoiceOver check in Spanish is still to be done by a person.

## If the City's data service is down
The website asks the City's Data Portal for the list on every visit and keeps a saved copy in the browser, so repeat visitors and offline use work. A first-time visitor has no saved copy, so the website also carries its own copy of the City's data:
- `scripts/snapshot.mjs` (`npm run snapshot`) writes `public/data/properties.json` with only the fields the website reads. It runs before every deploy and once a day (the schedule in `.github/workflows/firebase-hosting-merge.yml`). The file is not committed (`public/data/` is ignored).
- If the City is not answering, the script keeps the copy the live website already has, so an outage never erases it. Failing that, it uses `scripts/snapshot-seed.json`, a copy committed with the code (598 rows from June 2025 data), which only matters for the very first deploy or a long outage. It never fails the build; with no copy anywhere it only warns.
- To refresh the seed from a browser that has loaded the website, export the `cache` store of its `chicago-affordable-housing` IndexedDB database and convert the properties back to the City's field names (the same fields as `FIELDS` in the script).
- When loading, the website tries, in order: the City's service, the copy saved in this browser, the website's own copy. If all fail, it says the City's data service may be temporarily unavailable.
- The footer's "City data last updated" date comes from the copy's own date, not the day it was fetched.

## Data notes
The portal's `property_type` values are inconsistent (for example "Multfamily", "Mutifamily"). `src/data/api.ts`
groups them into a smaller set of categories; the original value is kept as `propertyTypeRaw`. The footer shows when the City's data file last changed (the `Last-Modified` header of the same response that delivers the data).

Saved data lives in the browser's IndexedDB database `chicago-affordable-housing` (stores: `cache`, `favorites`, `notes`, `tracking`, `known`). That name, and the identifier inside backup files, keep the website's earlier name on purpose, so nothing saved is lost.

## Disclaimer
Not affiliated with or endorsed by the City of Chicago. The data is not a complete list of affordable housing in
Chicago. For information, call (877) 428-8844 or visit http://www.ilhousingsearch.org/.

## License
MIT
