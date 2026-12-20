// Saves a copy of the City's housing data inside the website (public/data/properties.json), so a first-time visitor
// still sees the list when the City's data service is down. Run before every build and once a day (see the workflow).
//
// Where the copy comes from, in order:
//   1. the City's data service;
//   2. the copy the live website already carries (so a day when the City is down does not erase it);
//   3. a copy already on this computer;
//   4. scripts/snapshot-seed.json, a copy committed with the code, for the very first deploy or a long outage.
// This script never fails the build: with no copy at all, the website simply has no fallback.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const DATA_URL = 'https://data.cityofchicago.org/resource/uahe-iimk.json?$limit=5000'
export const LIVE_SNAPSHOT_URL = 'https://chicagohousingfinder.org/data/properties.json'
export const SEED_FILE = resolve(dirname(fileURLToPath(import.meta.url)), 'snapshot-seed.json')
export const OUT_FILE = resolve(dirname(fileURLToPath(import.meta.url)), '../public/data/properties.json')

/** The fields the website reads (src/data/api.ts RawRow). Everything else the City sends is left out to keep the file small. */
export const FIELDS = [
  'community_area',
  'community_area_number',
  'property_type',
  'property_name',
  'address',
  'zip_code',
  'phone_number',
  'management_company',
  'units',
  'latitude',
  'longitude',
]

/** A real response has hundreds of rows. A handful means something went wrong, and must never replace a good copy. */
export const MIN_ROWS = 50

/** True when the value looks like a copy this script wrote. */
export function isUsableSnapshot(value) {
  if (!value || typeof value !== 'object') return false
  const rows = value.rows
  if (!Array.isArray(rows) || rows.length < MIN_ROWS) return false
  return rows.every((row) => row && typeof row === 'object' && !Array.isArray(row) && typeof row.property_name === 'string')
}

/** The file's contents from the City's rows, or null if the rows do not look right. `lastModified` is the response's Last-Modified header. */
export function buildSnapshot(rows, lastModified, now = new Date()) {
  if (!Array.isArray(rows)) return null
  const kept = rows
    .filter((row) => row && typeof row === 'object')
    .map((row) => Object.fromEntries(FIELDS.filter((f) => typeof row[f] === 'string').map((f) => [f, row[f]])))
  const time = lastModified ? Date.parse(lastModified) : NaN
  const snapshot = {
    updated: Number.isFinite(time) ? new Date(time).toISOString() : null,
    fetched: now.toISOString(),
    rows: kept,
  }
  return isUsableSnapshot(snapshot) ? snapshot : null
}

async function getJson(fetchImpl, url, timeoutMs) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) })
  if (!res.ok) throw new Error(`${url} answered ${res.status}`)
  return { body: await res.json(), lastModified: res.headers.get('Last-Modified') }
}

async function save(file, snapshot) {
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, `${JSON.stringify(snapshot)}\n`)
}

/** Fetch and save the copy. Returns where it came from: 'city', 'live', 'kept', 'seed' or 'none'. Never throws. */
export async function run({
  fetchImpl = fetch,
  file = OUT_FILE,
  seedFile = SEED_FILE,
  log = console.log,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  attempts = 3,
  timeoutMs = 30000,
  retryMs = 10000,
} = {}) {
  for (let i = 1; i <= attempts; i++) {
    try {
      const { body, lastModified } = await getJson(fetchImpl, DATA_URL, timeoutMs)
      const snapshot = buildSnapshot(body, lastModified)
      if (!snapshot) throw new Error('the City sent something that does not look like the housing list')
      await save(file, snapshot)
      log(`Saved ${snapshot.rows.length} rows from the City's data service.`)
      return 'city'
    } catch (error) {
      log(`City data attempt ${i} of ${attempts} failed: ${error.message}`)
      if (i < attempts) await sleep(retryMs)
    }
  }
  try {
    const { body } = await getJson(fetchImpl, LIVE_SNAPSHOT_URL, timeoutMs)
    if (!isUsableSnapshot(body)) throw new Error('the live copy is not usable')
    await save(file, body)
    log(`The City is not answering, so kept the copy the live website already has (${body.rows.length} rows, data from ${body.updated ?? 'an unknown date'}).`)
    return 'live'
  } catch (error) {
    log(`Could not get the live website's copy: ${error.message}`)
  }
  try {
    if (isUsableSnapshot(JSON.parse(await readFile(file, 'utf8')))) {
      log('Using the copy already on this computer.')
      return 'kept'
    }
  } catch {
    // No copy here either.
  }
  try {
    const seed = JSON.parse(await readFile(seedFile, 'utf8'))
    if (isUsableSnapshot(seed)) {
      await save(file, seed)
      log(`Using the copy committed with the code (${seed.rows.length} rows, data from ${seed.updated ?? 'an unknown date'}).`)
      return 'seed'
    }
  } catch {
    // No seed either.
  }
  log('WARNING: no copy of the data this time, so the website has no fallback if the City is down.')
  return 'none'
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await run()
