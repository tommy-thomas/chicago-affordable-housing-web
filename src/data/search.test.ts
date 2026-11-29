import { describe, expect, it } from 'vitest'
import { applyFilters, filtersToParams, matchesQuery, normalizeText, parseFilters } from './filters'
import type { Property } from '../types'

const place = (over: Partial<Property>): Property => ({
  id: 'x', name: 'Hairpin Lofts', address: '1000 S. Michigan Ave.', zip: '60605', phone: '', managementCompany: 'Willow Bridge',
  units: 10, propertyType: 'ARO', propertyTypeRaw: 'ARO', communityArea: 'Loop', communityAreaNumber: '32', lat: 41.87, lng: -87.62, ...over,
})

describe('search matching', () => {
  const p = place({})

  it('matches name, address, zip, community area and manager', () => {
    for (const q of ['hairpin', 'michigan', '60605', 'loop', 'willow']) expect(matchesQuery(p, q), q).toBe(true)
  })

  it('ignores case, punctuation and extra spaces', () => {
    expect(matchesQuery(p, '  HAIRPIN   lofts ')).toBe(true)
    expect(matchesQuery(p, 's. michigan ave.')).toBe(true)
  })

  it('treats street abbreviations and full words the same', () => {
    expect(matchesQuery(p, 'south michigan avenue')).toBe(true)
    expect(matchesQuery(place({ address: '3414 W. Diversey Ave.' }), 'west diversey avenue')).toBe(true)
    expect(normalizeText('North Clark Street')).toBe('n clark st')
  })

  it('requires every word to match', () => {
    expect(matchesQuery(p, 'hairpin michigan')).toBe(true)
    expect(matchesQuery(p, 'hairpin avondale')).toBe(false)
  })

  it('matches everything for an empty or blank query', () => {
    expect(matchesQuery(p, '')).toBe(true)
    expect(matchesQuery(p, '   ')).toBe(true)
  })

  it('does not match unrelated text', () => {
    expect(matchesQuery(p, '99999')).toBe(false)
  })
})

describe('search in filters', () => {
  const list = [
    place({ id: '1', name: 'Alpha Court', zip: '60601', propertyType: 'Senior' }),
    place({ id: '2', name: 'Beta Flats', zip: '60647', propertyType: 'ARO' }),
  ]

  it('combines the query with the other filters', () => {
    expect(applyFilters(list, { audiences: [], types: [], communities: [], query: 'beta' }).map((x) => x.id)).toEqual(['2'])
    expect(applyFilters(list, { audiences: [], types: ['Senior'], communities: [], query: 'beta' })).toEqual([])
    expect(applyFilters(list, { audiences: [], types: [], communities: [], query: '6064' }).map((x) => x.id)).toEqual(['2'])
  })

  it('round-trips the query through the URL and omits a blank one', () => {
    const f = { audiences: [], types: [], communities: [], query: 'main st' }
    expect(parseFilters(filtersToParams(f)).query).toBe('main st')
    expect(filtersToParams({ ...f, query: '   ' }).has('q')).toBe(false)
  })
})
