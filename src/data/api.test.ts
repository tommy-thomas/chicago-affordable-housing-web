import { afterEach, describe, expect, it, vi } from 'vitest'
import fixture from '../test/fixture.json'
import { categorizeType, fetchSnapshot, normalizeRows, parseSnapshot, type RawRow } from './api'
import { resetDataDate } from './dataDate'

describe('categorizeType', () => {
  it.each([
    ['Multfamily', 'Multifamily'],
    ['Mutifamily', 'Multifamily'],
    ['Seniors', 'Senior'],
    ['Senior HUD 202', 'Senior'],
    ['65+/Supportive', 'Senior'],
    ['Supportive/Veterans', 'Veterans'],
    ['SRO/Supportive', 'SRO'],
    ['Multifamily/Artists', 'Artist Housing'],
    ['ARO', 'ARO'],
    ['', 'Other'],
  ])('%s -> %s', (raw, expected) => expect(categorizeType(raw)).toBe(expected))
})

describe('normalizeRows', () => {
  const rows = fixture as RawRow[]

  it('parses numbers and coordinates', () => {
    const [first] = normalizeRows(rows)
    expect(first.name).toBe('Hairpin Lofts')
    expect(first.units).toBe(25)
    expect(first.lat).toBeCloseTo(41.932, 2)
    expect(first.lng).toBeCloseTo(-87.713, 2)
  })

  it('produces unique, stable ids', () => {
    const ids = normalizeRows(rows).map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(normalizeRows(rows).map((p) => p.id)).toEqual(ids)
  })

  it('disambiguates duplicate rows', () => {
    const dup = [rows[0], rows[0]]
    const [a, b] = normalizeRows(dup)
    expect(a.id).not.toBe(b.id)
  })

  it('drops coordinates when missing', () => {
    const [p] = normalizeRows([{ property_name: 'X', latitude: '', longitude: '-87.6' }])
    expect(p.lat).toBeNull()
    expect(p.lng).toBeNull()
  })
})

describe('the website\'s own copy of the City data', () => {
  const rows = fixture as RawRow[]
  afterEach(() => {
    vi.unstubAllGlobals()
    resetDataDate()
  })
  const respond = (status: number, body: unknown) =>
    vi.stubGlobal('fetch', vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })))

  it('parseSnapshot accepts a copy with rows and keeps its date', () => {
    expect(parseSnapshot({ updated: '2025-06-02T23:08:38.000Z', rows })?.rows).toHaveLength(rows.length)
    expect(parseSnapshot({ updated: '2025-06-02T23:08:38.000Z', rows })?.updated).toBe('2025-06-02T23:08:38.000Z')
    expect(parseSnapshot({ updated: 'not a date', rows })?.updated).toBeNull()
    expect(parseSnapshot({ rows })?.updated).toBeNull()
  })

  it.each([
    ['nothing', null],
    ['a list instead of the copy', [{ property_name: 'x' }]],
    ['no rows', { rows: [] }],
    ['rows that are not objects', { rows: ['a', 'b'] }],
    ['rows that are lists', { rows: [[1]] }],
    ['text', 'hello'],
  ])('parseSnapshot rejects %s', (_name, value) => expect(parseSnapshot(value)).toBeNull())

  it('fetchSnapshot turns the copy into properties and remembers the date the City changed its data', async () => {
    respond(200, { updated: '2025-06-02T23:08:38.000Z', rows })
    const properties = await fetchSnapshot()
    expect(properties.map((p) => p.name)).toEqual(normalizeRows(rows).map((p) => p.name))
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe('./data/properties.json')
    expect(localStorage.getItem('chicago-affordable-housing:data-date')).toBe('2025-06-02T23:08:38.000Z')
  })

  it('fetchSnapshot fails when the file is missing, is a web page, or has no rows', async () => {
    respond(404, 'not found')
    await expect(fetchSnapshot()).rejects.toThrow('404')
    respond(200, '<!doctype html><html></html>')
    await expect(fetchSnapshot()).rejects.toThrow()
    respond(200, { rows: [] })
    await expect(fetchSnapshot()).rejects.toThrow('not usable')
  })
})
