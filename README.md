# Chicago Housing Finder (web)

A website for browsing affordable rental housing developments in Chicago, live at https://chicagohousingfinder.org. It is a rebuild of the
[Android app](https://github.com/tommy-thomas/Chicago-Affordable-Housing) and uses the same data source: the
[City of Chicago Data Portal](https://data.cityofchicago.org/Community-Economic-Development/Affordable-Rental-Housing-Developments/s6ha-ppgi/about_data).

## Features
- Map of all developments (Leaflet + OpenStreetMap, with a satellite layer), with marker clustering
- Search by name, address, zip code, community area or manager. Street words match either way ("South Michigan Avenue" finds "S. Michigan Ave.")
- Sort by name, most units, fewest units, or nearest. "Search this area" limits the list to what is on the map after you move it, and the list keeps your place when you come back from a property
- "Near me" sorts by distance and shows your position on the map. Your location is held in memory only while the app is open: it is never saved, put in the URL, or sent anywhere
- Each row shows a colored type badge, the unit count in bold, and a Call button that dials the property (extensions are shown as text, since phone links cannot dial them)
- Plain-language explanations of each property type and a "How to apply" section
- Filter by property type and community area; filters live in the URL so views are shareable
- A property's details open beside the map on a computer (a full-screen sheet on a phone), so the map, list, filters and your place stay exactly as they were. Closing returns focus to where you were; links to a property still work
- Favorites and personal notes, saved in your browser (IndexedDB). Nothing is sent to a server.
- Data is cached locally, so the app still loads if the portal is unreachable

See [ROADMAP.md](ROADMAP.md) for what has been built and what is planned next.

## Stack
React, TypeScript, Vite, React Router, TanStack Query, react-leaflet, `idb`, Vitest.
No API keys are needed.

## Development
```bash
npm install
npm run dev      # start the dev server
npm test         # run unit tests
npm run lint
npm run build    # production build in dist/ (static files)
```

The build uses relative paths and hash routing, so `dist/` can be hosted on any static host (GitHub Pages, Netlify, etc.).

## Deployment
The site is hosted on Firebase Hosting. Pushes to `main` deploy to the live site and pull requests get a preview URL
(`.github/workflows/firebase-hosting-*.yml`). Each workflow builds the app, then deploys `dist/` using the settings in
`firebase.json` and `.firebaserc`. The deploy credentials are stored as a GitHub Actions secret, not in the repo.

## Data notes
The portal's `property_type` values are inconsistent (for example "Multfamily", "Mutifamily"). `src/data/api.ts`
groups them into a smaller set of categories; the original value is kept as `propertyTypeRaw`.

## Disclaimer
Not affiliated with or endorsed by the City of Chicago. The data is not a complete list of affordable housing in
Chicago. For information, call (877) 428-8844 or visit http://www.ilhousingsearch.org/.

## License
MIT
