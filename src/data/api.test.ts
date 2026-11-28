import { describe, expect, it } from 'vitest'
import fixture from '../test/fixture.json'
import { categorizeType, normalizeRows, type RawRow } from './api'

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
