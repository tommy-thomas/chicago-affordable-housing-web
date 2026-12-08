import { describe, expect, it } from 'vitest'
import fixture from '../test/fixture.json'
import { normalizeRows, type RawRow } from './api'
import { en } from '../i18n/en'
import { es } from '../i18n/es'
import { deriveResults, emptyMessage, filterOptions, listKeys, neighborsOf, openPoint, type ResultsInput } from './explore'
import type { Property } from '../types'

const properties = normalizeRows(fixture as RawRow[])
const none = { audiences: [], types: [], communities: [], query: '' }
const base: ResultsInput = { properties, filters: none, location: null, area: null, table: false, sortParam: null, tsortParam: null }
const ids = (list: Property[]) => list.map((p) => p.id)
const byName = (list: Property[]) => [...list].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }))
const first = properties[0] as Property & { lat: number; lng: number }
const around = { south: first.lat - 0.0005, west: first.lng - 0.0005, north: first.lat + 0.0005, east: first.lng + 0.0005 }

describe('deriveResults with nothing chosen', () => {
  const r = deriveResults(base)
  it('shows every property, A to Z', () => {
    expect(r.filtered).toHaveLength(properties.length)
    expect(r.sortKey).toBe('name')
    expect(ids(r.shown)).toEqual(ids(byName(properties)))
  })
  it('has no distances, and the table starts in the list order', () => {
    expect(r.distances).toBeUndefined()
    expect(r.tableSort).toEqual({ column: 'name', dir: 'asc' })
    expect(r.ordered).toBe(r.shown)
    expect(r.emptyState).toBe('none')
  })
})

describe('filters', () => {
  it('narrow what is shown and what the map gets', () => {
    const type = properties[0].propertyType
    const r = deriveResults({ ...base, filters: { ...none, types: [type] } })
    expect(r.filtered.length).toBeGreaterThan(0)
    expect(r.filtered.every((p) => p.propertyType === type)).toBe(true)
    expect(ids(r.shown).sort()).toEqual(ids(r.filtered).sort())
  })
})

describe('a location (Near me)', () => {
  const here = { lat: first.lat, lng: first.lng }
  it('gives every filtered place a distance, and makes nearest first the default', () => {
    const r = deriveResults({ ...base, location: here })
    expect(r.distances?.size).toBe(properties.length)
    expect(r.sortKey).toBe('nearest')
    expect(r.shown[0].id).toBe(first.id)
    expect(r.tableSort).toEqual({ column: 'distance', dir: 'asc' })
  })
  it('lets a chosen sort win over nearest', () => {
    const r = deriveResults({ ...base, location: here, sortParam: 'units' })
    expect(r.sortKey).toBe('units')
    expect(r.shown[0].units).toBe(Math.max(...properties.map((p) => p.units)))
  })
})

describe('sorting', () => {
  it('ignores "nearest" when the location is not known, and ignores nonsense', () => {
    expect(deriveResults({ ...base, sortParam: 'nearest' }).sortKey).toBe('name')
    expect(deriveResults({ ...base, sortParam: 'bogus' }).sortKey).toBe('name')
  })
  it('sorts by units either way', () => {
    const most = deriveResults({ ...base, sortParam: 'units' }).shown.map((p) => p.units)
    expect(most).toEqual([...most].sort((a, b) => b - a))
    const fewest = deriveResults({ ...base, sortParam: 'units-asc' }).shown.map((p) => p.units)
    expect(fewest).toEqual([...fewest].sort((a, b) => a - b))
  })
})

describe('the map area', () => {
  it('limits what is shown, but not what the map gets', () => {
    const r = deriveResults({ ...base, area: around })
    expect(r.shown.length).toBeGreaterThan(0)
    expect(r.shown.length).toBeLessThan(properties.length)
    expect(r.shown.map((p) => p.id)).toContain(first.id)
    expect(r.filtered).toHaveLength(properties.length)
  })
  it('does not apply in the table, which has no map to move', () => {
    const r = deriveResults({ ...base, area: around, table: true })
    expect(r.shown).toHaveLength(properties.length)
  })
})

describe('the table order', () => {
  it('uses the column from the address, and the table order is what is on screen', () => {
    const r = deriveResults({ ...base, table: true, tsortParam: 'units:desc' })
    expect(r.tableSort).toEqual({ column: 'units', dir: 'desc' })
    const units = r.tableRows.map((p) => p.units)
    expect(units).toEqual([...units].sort((a, b) => b - a))
    expect(r.ordered).toBe(r.tableRows)
  })
  it('falls back to the list order for a distance sort with no location', () => {
    const r = deriveResults({ ...base, table: true, tsortParam: 'distance:asc' })
    expect(r.tableSort).toEqual({ column: 'name', dir: 'asc' })
  })
  it('keeps a distance sort when the location is known', () => {
    const r = deriveResults({ ...base, table: true, tsortParam: 'distance:desc', location: { lat: first.lat, lng: first.lng } })
    expect(r.tableSort).toEqual({ column: 'distance', dir: 'desc' })
  })
  it('ignores a damaged value', () => {
    expect(deriveResults({ ...base, table: true, tsortParam: 'x:y' }).tableSort).toEqual({ column: 'name', dir: 'asc' })
  })
  it('is only worked out for the table; otherwise the rows are the list', () => {
    const r = deriveResults({ ...base, table: false, tsortParam: 'units:desc' })
    expect(r.tableRows).toBe(r.shown)
    expect(r.ordered).toBe(r.shown)
  })
})

describe('why the list is empty', () => {
  it('is "nothing-matches" when the search and filters match nothing', () => {
    const r = deriveResults({ ...base, filters: { ...none, query: 'zzzzqqqq' } })
    expect(r.shown).toHaveLength(0)
    expect(r.emptyState).toBe('nothing-matches')
  })
  it('is "area-empty" when places match but the map area has none', () => {
    const r = deriveResults({ ...base, area: { south: 10, west: 10, north: 11, east: 11 } })
    expect(r.filtered.length).toBeGreaterThan(0)
    expect(r.emptyState).toBe('area-empty')
  })
  it('is "nothing-matches", not "area-empty", when both apply', () => {
    const r = deriveResults({ ...base, filters: { ...none, query: 'zzzzqqqq' }, area: { south: 10, west: 10, north: 11, east: 11 } })
    expect(r.emptyState).toBe('nothing-matches')
  })
  it('is "none" for the table even with an empty map area, because the area does not apply there', () => {
    const r = deriveResults({ ...base, table: true, area: { south: 10, west: 10, north: 11, east: 11 } })
    expect(r.emptyState).toBe('none')
  })
  it('has the words to say for each', () => {
    expect(emptyMessage('nothing-matches', en)).toBe('No properties match your search and filters.')
    expect(emptyMessage('area-empty', en)).toBe('No properties in this map area.')
    expect(emptyMessage('none', en)).toBe('')
    expect(emptyMessage('nothing-matches', es)).toBe(es.results.nothingMatches)
    expect(emptyMessage('area-empty', es)).toBe(es.results.areaEmpty)
    expect(emptyMessage('none', es)).toBe('')
  })
})

describe('filterOptions', () => {
  it('lists each property type and community once, in order', () => {
    const { types, communities } = filterOptions(properties)
    expect(types).toEqual([...new Set(properties.map((p) => p.propertyType))].sort((a, b) => a.localeCompare(b)))
    expect(communities).toEqual([...new Set(properties.map((p) => p.communityArea))].sort((a, b) => a.localeCompare(b)))
  })
})

describe('openPoint and neighborsOf', () => {
  it('finds the open place on the map', () => {
    expect(openPoint(properties, first.id)).toEqual({ id: first.id, lat: first.lat, lng: first.lng })
  })
  it('gives nothing for no open place, an unknown one, or one without a location', () => {
    expect(openPoint(properties, undefined)).toBeNull()
    expect(openPoint(properties, 'nope')).toBeNull()
    expect(openPoint([{ ...first, lat: null, lng: null }], first.id)).toBeNull()
  })
  it('names the place before and after in the order on screen', () => {
    const list = byName(properties)
    expect(neighborsOf(list, list[1].id)).toEqual({ previous: list[0], next: list[2] })
    expect(neighborsOf(list, list[0].id)).toEqual({ previous: undefined, next: list[1] })
    expect(neighborsOf(list, list[list.length - 1].id)).toEqual({ previous: list[list.length - 2], next: undefined })
    expect(neighborsOf(list, 'nope')).toEqual({})
    expect(neighborsOf(list, undefined)).toEqual({})
  })
})

describe('listKeys', () => {
  const input = { filters: none, sortKey: 'name' as const, area: null, view: 'map', tableSort: { column: 'name' as const, dir: 'asc' as const } }

  it('names the list by its filters, sort, area and view', () => {
    expect(listKeys(input).scroll).toBe('|name||map')
    expect(listKeys({ ...input, filters: { ...none, query: 'a' }, sortKey: 'units', view: 'list' }).scroll).toBe('q=a|units||list')
    expect(listKeys({ ...input, area: { south: 1, west: 2, north: 3, east: 4 } }).scroll).toContain('1.0000,2.0000,3.0000,4.0000')
  })

  it('changes for a new search, filter, sort, area or view', () => {
    const a = listKeys(input)
    for (const other of [
      { ...input, filters: { ...none, query: 'x' } },
      { ...input, sortKey: 'units' as const },
      { ...input, area: { south: 1, west: 2, north: 3, east: 4 } },
      { ...input, view: 'list' },
    ]) {
      expect(listKeys(other).scroll).not.toBe(a.scroll)
      expect(listKeys(other).batches).not.toBe(a.batches)
    }
  })

  it('re-sorting the table starts the batches over, but is not a different list for scroll position', () => {
    const table = { ...input, view: 'table' }
    const a = listKeys(table)
    const b = listKeys({ ...table, tableSort: { column: 'units', dir: 'desc' } })
    expect(b.scroll).toBe(a.scroll)
    expect(b.batches).not.toBe(a.batches)
    expect(b.batches).toBe(`${a.scroll}|units:desc`)
  })

  it('leaves the table sort out of the key for the other views', () => {
    const a = listKeys(input)
    const b = listKeys({ ...input, tableSort: { column: 'units', dir: 'desc' } })
    expect(b.batches).toBe(a.batches)
  })
})

describe('the table\'s Type column', () => {
  it('is ordered by the label it is given', () => {
    const typed = [
      { ...properties[0], id: 'x', name: 'X', propertyType: 'Senior' },
      { ...properties[1], id: 'y', name: 'Y', propertyType: 'Supportive' },
    ]
    const label = (type: string) => (type === 'Senior' ? 'Para personas mayores' : 'Con servicios de apoyo')
    const r = deriveResults({ ...base, properties: typed, table: true, tsortParam: 'type:asc', typeLabel: label })
    expect(ids(r.tableRows)).toEqual(['y', 'x'])
    expect(ids(deriveResults({ ...base, properties: typed, table: true, tsortParam: 'type:asc' }).tableRows)).toEqual(['x', 'y'])
  })
})
