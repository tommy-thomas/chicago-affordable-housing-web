import { describe, expect, it } from 'vitest'
import { parseSort, SORT_LABELS, sortProperties } from './sort'
import type { Property } from '../types'

const p = (id: string, name: string, units: number) => ({ id, name, units }) as Property

const list = [p('c', 'Charlie Court', 10), p('a', 'alpha apts', 40), p('b', 'Bravo Flats', 40), p('n', '1000M', 5), p('m', '200 Main', 5)]

describe('parseSort', () => {
  it('accepts the known keys and rejects anything else', () => {
    for (const k of Object.keys(SORT_LABELS)) expect(parseSort(k)).toBe(k)
    expect(parseSort('bogus')).toBeNull()
    expect(parseSort('')).toBeNull()
    expect(parseSort(null)).toBeNull()
  })
})

describe('sortProperties', () => {
  const names = (xs: Property[]) => xs.map((x) => x.name)

  it('sorts by name ignoring case and ordering numbers naturally', () => {
    expect(names(sortProperties(list, 'name'))).toEqual(['200 Main', '1000M', 'alpha apts', 'Bravo Flats', 'Charlie Court'].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })))
    expect(names(sortProperties(list, 'name')).slice(0, 2)).toEqual(['200 Main', '1000M'])
  })

  it('sorts by most units, breaking ties by name', () => {
    expect(names(sortProperties(list, 'units'))).toEqual(['alpha apts', 'Bravo Flats', 'Charlie Court', '200 Main', '1000M'])
  })

  it('sorts by fewest units, breaking ties by name', () => {
    expect(names(sortProperties(list, 'units-asc'))).toEqual(['200 Main', '1000M', 'Charlie Court', 'alpha apts', 'Bravo Flats'])
  })

  it('sorts nearest first, breaking ties by name', () => {
    const distances = new Map([['a', 2], ['b', 0.5], ['c', 0.5], ['n', 9], ['m', 1]])
    expect(names(sortProperties(list, 'nearest', distances))).toEqual(['Bravo Flats', 'Charlie Court', '200 Main', 'alpha apts', '1000M'])
  })

  it('puts properties with no distance last when sorting nearest', () => {
    const distances = new Map([['c', 3]])
    expect(sortProperties(list, 'nearest', distances)[0].id).toBe('c')
  })

  it('falls back to name when "nearest" is asked for without distances', () => {
    expect(sortProperties(list, 'nearest').map((x) => x.id)).toEqual(sortProperties(list, 'name').map((x) => x.id))
  })

  it('does not change the array it was given', () => {
    const copy = [...list]
    sortProperties(list, 'units')
    expect(list).toEqual(copy)
  })
})
