/// <reference types="node" />
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { normalizeRows, parseSnapshot } from './api'
import { buildSnapshot, DATA_URL, FIELDS, isUsableSnapshot, LIVE_SNAPSHOT_URL, MIN_ROWS, run, SEED_FILE } from '../../scripts/snapshot.mjs'

const city = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    property_name: `Place ${i}`, address: `${i} Main St`, units: '10', property_type: 'ARO', latitude: '41.9', longitude: '-87.6',
    ':@computed_region': 'noise', location: { type: 'Point' }, zip_code: '60601',
  }))

let dir = ''
let file = ''
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'snapshot-'))
  file = join(dir, 'data', 'properties.json')
})
afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

const json = (body: unknown, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { headers })
const options = (fetchImpl: typeof fetch) => ({ fetchImpl, file, seedFile: join(dir, 'no-seed.json'), log: vi.fn(), sleep: async () => {}, attempts: 2 })

describe('buildSnapshot', () => {
  it('keeps only the fields the website reads, and the date the City changed the data', () => {
    const snapshot = buildSnapshot(city(MIN_ROWS), 'Mon, 02 Jun 2025 23:08:38 GMT', new Date('2026-12-19T10:00:00Z'))!
    expect(snapshot.updated).toBe('2025-06-02T23:08:38.000Z')
    expect(snapshot.fetched).toBe('2026-12-19T10:00:00.000Z')
    expect(Object.keys(snapshot.rows[0]).sort()).toEqual(
      ['address', 'latitude', 'longitude', 'property_name', 'property_type', 'units', 'zip_code'],
    )
    expect(FIELDS).toContain('community_area_number')
  })

  it('has no date when the City does not say', () => {
    expect(buildSnapshot(city(MIN_ROWS), null)!.updated).toBeNull()
    expect(buildSnapshot(city(MIN_ROWS), 'garbage')!.updated).toBeNull()
  })

  it('needs at least 50 rows', () => {
    expect(MIN_ROWS).toBe(50)
    expect(buildSnapshot(city(10), null)).toBeNull()
    expect(buildSnapshot(city(49), null)).toBeNull()
    expect(buildSnapshot(city(50), null)).not.toBeNull()
  })

  it('refuses anything that is not a full list, so a bad answer never replaces a good copy', () => {
    expect(buildSnapshot(city(MIN_ROWS - 1), null)).toBeNull()
    expect(buildSnapshot({ error: true }, null)).toBeNull()
    expect(buildSnapshot('<html>', null)).toBeNull()
    expect(buildSnapshot([{ address: 'no name' }, ...city(MIN_ROWS)].slice(0, MIN_ROWS), null)).toBeNull()
  })
})

describe('isUsableSnapshot', () => {
  it('needs enough rows with names', () => {
    expect(isUsableSnapshot({ rows: city(MIN_ROWS) })).toBe(true)
    expect(isUsableSnapshot({ rows: city(MIN_ROWS - 1) })).toBe(false)
    expect(isUsableSnapshot(null)).toBe(false)
    expect(isUsableSnapshot({ rows: 'x' })).toBe(false)
  })
})

describe('run', () => {
  it('saves the City data when it answers', async () => {
    const fetchImpl = vi.fn(async (_url: string) => json(city(MIN_ROWS + 5), { 'Last-Modified': 'Mon, 02 Jun 2025 23:08:38 GMT' }))
    expect(await run(options(fetchImpl as unknown as typeof fetch))).toBe('city')
    const saved = JSON.parse(await readFile(file, 'utf8'))
    expect(saved.rows).toHaveLength(MIN_ROWS + 5)
    expect(saved.updated).toBe('2025-06-02T23:08:38.000Z')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(fetchImpl.mock.calls[0][0]).toBe(DATA_URL)
  })

  it('tries again when the City does not answer, then succeeds', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('down', { status: 503 }))
      .mockResolvedValueOnce(json(city(MIN_ROWS)))
    expect(await run(options(fetchImpl))).toBe('city')
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })

  it('treats a short or odd answer from the City like no answer, and falls back to the live copy', async () => {
    const live = { updated: null, fetched: '2026-12-18T10:00:00.000Z', rows: city(MIN_ROWS) }
    const fetchImpl = vi.fn(async (url: string) => (url === LIVE_SNAPSHOT_URL ? json(live) : json(city(3))))
    expect(await run(options(fetchImpl as unknown as typeof fetch))).toBe('live')
    expect(JSON.parse(await readFile(file, 'utf8')).rows).toHaveLength(MIN_ROWS)
  })

  it('keeps the live website\'s copy when the City is down, so an outage never erases it', async () => {
    const live = { updated: '2025-06-02T23:08:38.000Z', fetched: '2026-12-18T10:00:00.000Z', rows: city(MIN_ROWS) }
    const fetchImpl = vi.fn(async (url: string) => (url === LIVE_SNAPSHOT_URL ? json(live) : new Response('down', { status: 503 })))
    expect(await run(options(fetchImpl as unknown as typeof fetch))).toBe('live')
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual(live)
  })

  it('does not save a live copy that is not a copy (the site answers with a web page)', async () => {
    const fetchImpl = vi.fn(async (url: string) => (url === LIVE_SNAPSHOT_URL ? json({ html: true }) : new Response('down', { status: 503 })))
    expect(await run(options(fetchImpl as unknown as typeof fetch))).toBe('none')
    await expect(readFile(file, 'utf8')).rejects.toThrow()
  })

  it('keeps a copy already on this computer when neither source answers', async () => {
    await run(options(vi.fn(async () => json(city(MIN_ROWS))) as unknown as typeof fetch))
    const before = await readFile(file, 'utf8')
    const down = vi.fn(async () => new Response('down', { status: 503 }))
    expect(await run(options(down as unknown as typeof fetch))).toBe('kept')
    expect(await readFile(file, 'utf8')).toBe(before)
  })

  it('falls back to the seed committed with the code when nothing else works, and ignores a bad seed', async () => {
    const down = vi.fn(async () => new Response('down', { status: 503 })) as unknown as typeof fetch
    const seed = { updated: '2025-06-02T23:08:38.000Z', fetched: '2026-12-19T00:00:00.000Z', rows: city(MIN_ROWS) }
    const seedFile = join(dir, 'seed.json')
    await writeFile(seedFile, JSON.stringify(seed))
    expect(await run({ ...options(down), seedFile })).toBe('seed')
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual(seed)
    await rm(file)
    await writeFile(seedFile, JSON.stringify({ rows: [] }))
    expect(await run({ ...options(down), seedFile })).toBe('none')
  })

  it('prefers a copy already on this computer over the seed', async () => {
    await run(options(vi.fn(async () => json(city(MIN_ROWS))) as unknown as typeof fetch))
    const seedFile = join(dir, 'seed.json')
    await writeFile(seedFile, JSON.stringify({ rows: city(MIN_ROWS + 1) }))
    const down = vi.fn(async () => new Response('down', { status: 503 })) as unknown as typeof fetch
    expect(await run({ ...options(down), seedFile })).toBe('kept')
  })

  it('never throws, and says so, when there is no copy anywhere', async () => {
    const o = options(vi.fn(async () => { throw new Error('offline') }) as unknown as typeof fetch)
    expect(await run(o)).toBe('none')
    expect(o.log).toHaveBeenLastCalledWith(expect.stringContaining('no fallback'))
  })

  it('a damaged copy on this computer does not count', async () => {
    await run(options(vi.fn(async () => json(city(MIN_ROWS))) as unknown as typeof fetch))
    await writeFile(file, 'not json')
    const down = vi.fn(async () => new Response('down', { status: 503 }))
    expect(await run(options(down as unknown as typeof fetch))).toBe('none')
  })
})

describe('the seed committed with the code', () => {
  it('is a real, usable copy of the City list that the website can read', async () => {
    const seed = JSON.parse(await readFile(SEED_FILE, 'utf8'))
    expect(isUsableSnapshot(seed)).toBe(true)
    const parsed = parseSnapshot(seed)!
    expect(parsed.rows.length).toBeGreaterThan(500)
    expect(parsed.updated).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    const properties = normalizeRows(parsed.rows)
    expect(new Set(properties.map((p) => p.id)).size).toBe(properties.length)
    for (const p of properties) {
      expect(p.name, p.id).not.toBe('Unnamed property')
      // Every pin is in the Chicago area, so a damaged coordinate would show.
      if (p.lat !== null && p.lng !== null) {
        expect(p.lat).toBeGreaterThan(41.6)
        expect(p.lat).toBeLessThan(42.1)
        expect(p.lng).toBeGreaterThan(-88)
        expect(p.lng).toBeLessThan(-87.5)
      }
    }
    // Only the fields the website reads.
    for (const row of parsed.rows) for (const key of Object.keys(row)) expect(FIELDS).toContain(key)
  })
})
