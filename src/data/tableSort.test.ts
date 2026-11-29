import { describe, expect, it } from 'vitest'
import { nextTableSort, parseTableSort, sortByColumn, tableSortFromList, tableSortToParam } from './tableSort'
import type { Property } from '../types'

const mk = (id: string, name: string, units: number, community = 'Loop', address = '1 A St'): Property =>
  ({ id, name, units, communityArea: community, address, propertyType: 'ARO' }) as Property
const rows = [mk('a', 'Beta', 5, 'Uptown', '9 B St'), mk('b', 'Alpha', 20, 'Avondale', '10 A St'), mk('c', 'Gamma', 5, 'Loop', '2 C St')]
const ids = (l: Property[]) => l.map((p) => p.id).join('')

describe('table sorting', () => {
  it('sorts text columns, numbers in natural order, ascending and descending', () => {
    expect(ids(sortByColumn(rows, { column: 'name', dir: 'asc' }))).toBe('bac')
    expect(ids(sortByColumn(rows, { column: 'name', dir: 'desc' }))).toBe('cab')
    expect(ids(sortByColumn(rows, { column: 'community', dir: 'asc' }))).toBe('bca')
    expect(ids(sortByColumn(rows, { column: 'address', dir: 'asc' }))).toBe('cab')
  })
  it('sorts units, with ties broken by name so the order is stable', () => {
    expect(ids(sortByColumn(rows, { column: 'units', dir: 'desc' }))).toBe('bac')
    expect(ids(sortByColumn(rows, { column: 'units', dir: 'asc' }))).toBe('acb')
  })
  it('sorts by distance, with places that have none last', () => {
    const d = new Map([['a', 3], ['b', 1]])
    expect(ids(sortByColumn(rows, { column: 'distance', dir: 'asc' }, d))).toBe('bac')
  })
  it('does not change the list it is given', () => {
    const copy = [...rows]
    sortByColumn(rows, { column: 'units', dir: 'desc' })
    expect(rows).toEqual(copy)
  })
  it('flips direction on the same column and starts a new one ascending (units: most first)', () => {
    expect(nextTableSort({ column: 'name', dir: 'asc' }, 'name')).toEqual({ column: 'name', dir: 'desc' })
    expect(nextTableSort({ column: 'name', dir: 'desc' }, 'name')).toEqual({ column: 'name', dir: 'asc' })
    expect(nextTableSort({ column: 'name', dir: 'asc' }, 'community')).toEqual({ column: 'community', dir: 'asc' })
    expect(nextTableSort({ column: 'name', dir: 'asc' }, 'units')).toEqual({ column: 'units', dir: 'desc' })
  })
  it('round-trips through the address and ignores nonsense', () => {
    expect(parseTableSort(tableSortToParam({ column: 'units', dir: 'desc' }))).toEqual({ column: 'units', dir: 'desc' })
    expect(parseTableSort('bogus:asc')).toBeNull()
    expect(parseTableSort('name:sideways')).toBeNull()
    expect(parseTableSort(null)).toBeNull()
  })
  it('starts in the list\'s order', () => {
    expect(tableSortFromList('units')).toEqual({ column: 'units', dir: 'desc' })
    expect(tableSortFromList('units-asc')).toEqual({ column: 'units', dir: 'asc' })
    expect(tableSortFromList('nearest')).toEqual({ column: 'distance', dir: 'asc' })
    expect(tableSortFromList('name')).toEqual({ column: 'name', dir: 'asc' })
  })
})
