import { describe, expect, it } from 'vitest'
import fixture from '../test/fixture.json'
import { AUDIENCES, inAudiences } from './audiences'
import { CATEGORIES, normalizeRows, type RawRow } from './api'
import { applyFilters, filtersToParams, parseFilters } from './filters'

const props = normalizeRows(fixture as RawRow[])
const none = { audiences: [], types: [], communities: [], query: '' }

describe('audiences', () => {
  it('cover every property type the City uses, so no property is unreachable by group', () => {
    const covered = new Set(AUDIENCES.flatMap((a) => a.types))
    for (const category of CATEGORIES) expect(covered.has(category)).toBe(true)
  })

  it('has unique ids and labels', () => {
    expect(new Set(AUDIENCES.map((a) => a.id)).size).toBe(AUDIENCES.length)
    expect(new Set(AUDIENCES.map((a) => a.label)).size).toBe(AUDIENCES.length)
  })

  it('"anyone with a limited income" means Multifamily and ARO', () => {
    expect(inAudiences('ARO', ['income'])).toBe(true)
    expect(inAudiences('Multifamily', ['income'])).toBe(true)
    expect(inAudiences('Senior', ['income'])).toBe(false)
  })

  it('matches any chosen group, and everything when none is chosen', () => {
    expect(inAudiences('Senior', ['veterans', 'seniors'])).toBe(true)
    expect(inAudiences('Senior', ['veterans'])).toBe(false)
    expect(inAudiences('Senior', [])).toBe(true)
  })

  it('filters properties, together with the other filters', () => {
    const seniors = applyFilters(props, { ...none, audiences: ['seniors'] })
    expect(seniors.length).toBeGreaterThan(0)
    expect(seniors.every((p) => p.propertyType === 'Senior')).toBe(true)
    expect(applyFilters(props, { ...none, audiences: ['seniors'], types: ['ARO'] })).toHaveLength(0)
  })

  it('round-trips through the address, and ignores groups it does not know', () => {
    const f = { ...none, audiences: ['seniors', 'veterans'] }
    expect(filtersToParams(f).toString()).toBe('for=seniors&for=veterans')
    expect(parseFilters(filtersToParams(f))).toEqual(f)
    expect(parseFilters(new URLSearchParams('for=nonsense&for=seniors')).audiences).toEqual(['seniors'])
  })
})
