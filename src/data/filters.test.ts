import { describe, expect, it } from 'vitest'
import fixture from '../test/fixture.json'
import { normalizeRows, type RawRow } from './api'
import { applyFilters, filtersToParams, parseFilters, uniqueSorted } from './filters'

const props = normalizeRows(fixture as RawRow[])

describe('filters', () => {
  it('returns everything with empty filters', () => {
    expect(applyFilters(props, { audiences: [], types: [], communities: [], query: '' })).toHaveLength(props.length)
  })

  it('filters by type and community together', () => {
    const type = props[0].propertyType
    const community = props[0].communityArea
    const out = applyFilters(props, { audiences: [], types: [type], communities: [community], query: '' })
    expect(out.length).toBeGreaterThan(0)
    expect(out.every((p) => p.propertyType === type && p.communityArea === community)).toBe(true)
  })

  it('matches any of several communities', () => {
    const areas = [...new Set(props.map((p) => p.communityArea))].slice(0, 2)
    const out = applyFilters(props, { audiences: [], types: [], communities: areas, query: '' })
    expect(out.length).toBeGreaterThan(0)
    expect(out.every((p) => areas.includes(p.communityArea))).toBe(true)
  })

  it('round-trips through URL params', () => {
    const f = { audiences: [], types: ['ARO', 'Senior'], communities: ['Loop', 'Avondale'], query: '' }
    expect(parseFilters(filtersToParams(f))).toEqual(f)
  })

  it('still reads a single legacy community param', () => {
    expect(parseFilters(new URLSearchParams('community=Loop')).communities).toEqual(['Loop'])
  })

  it('uniqueSorted dedupes and sorts', () => {
    expect(uniqueSorted(['b', 'a', 'b', ''])).toEqual(['a', 'b'])
  })
})
