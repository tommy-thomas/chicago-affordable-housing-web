import { describe, expect, it } from 'vitest'
import fixture from '../test/fixture.json'
import { normalizeRows, type RawRow } from './api'
import { applyFilters, filtersToParams, parseFilters, uniqueSorted } from './filters'

const props = normalizeRows(fixture as RawRow[])

describe('filters', () => {
  it('returns everything with empty filters', () => {
    expect(applyFilters(props, { types: [], community: '' })).toHaveLength(props.length)
  })

  it('filters by type and community together', () => {
    const type = props[0].propertyType
    const community = props[0].communityArea
    const out = applyFilters(props, { types: [type], community })
    expect(out.length).toBeGreaterThan(0)
    expect(out.every((p) => p.propertyType === type && p.communityArea === community)).toBe(true)
  })

  it('round-trips through URL params', () => {
    const f = { types: ['ARO', 'Senior'], community: 'Loop' }
    expect(parseFilters(filtersToParams(f))).toEqual(f)
  })

  it('uniqueSorted dedupes and sorts', () => {
    expect(uniqueSorted(['b', 'a', 'b', ''])).toEqual(['a', 'b'])
  })
})
