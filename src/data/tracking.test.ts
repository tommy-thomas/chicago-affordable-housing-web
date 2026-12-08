import { describe, expect, it } from 'vitest'
import { arrangeFavorites, countByStatus } from './favoritesView'
import { STATUSES, cleanDate, formatDay, isStatusId, todayLocal, type Tracking } from './tracking'
import type { Property } from '../types'

describe('statuses', () => {
  it('are the seven agreed (their names, in the person\'s own words, are in the messages)', () => {
    expect(STATUSES.map((s) => s.id)).toEqual(['interested', 'called', 'applied', 'waitlist', 'approved', 'denied', 'not-pursuing'])
    expect(new Set(STATUSES.map((s) => s.id)).size).toBe(7)
  })
  it('recognizes only known ids', () => {
    expect(isStatusId('applied')).toBe(true)
    expect(isStatusId('bogus')).toBe(false)
    expect(isStatusId(5)).toBe(false)
  })
})

describe('dates', () => {
  it('accepts a real day or nothing, and nothing else', () => {
    expect(cleanDate('2026-11-29')).toBe('2026-11-29')
    expect(cleanDate('')).toBe('')
    for (const bad of ['2026-13-01', '2026-02-31', 'tomorrow', '11/29/2026', 5, null]) expect(cleanDate(bad)).toBeNull()
  })
  it('shows a day as the same day, never the day before', () => {
    expect(formatDay('2026-11-29')).toBe('Nov 29, 2026')
    expect(formatDay('2026-01-01')).toBe('Jan 1, 2026')
    expect(formatDay('')).toBe('')
  })
  it('uses the local calendar day for today', () => {
    expect(todayLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

const mk = (id: string, name: string) => ({ id, name }) as Property
const t = (propertyId: string, status: string, updatedAt: number): Tracking => ({ propertyId, status, date: '', updatedAt })
const favs = [mk('a', 'Alpha'), mk('b', 'Beta'), mk('c', 'Gamma')]
const track = new Map([['b', t('b', 'applied', 200)], ['c', t('c', 'applied', 300)]])

describe('arranging the saved places', () => {
  it('counts places with no record as Interested', () => {
    expect(Object.fromEntries(countByStatus(favs, track))).toEqual({ interested: 1, applied: 2 })
  })
  it('filters by status, treating no record as Interested', () => {
    expect(arrangeFavorites(favs, track, 'applied', 'name').map((p) => p.id)).toEqual(['b', 'c'])
    expect(arrangeFavorites(favs, track, 'interested', 'name').map((p) => p.id)).toEqual(['a'])
    expect(arrangeFavorites(favs, track, 'all', 'name')).toHaveLength(3)
  })
  it('sorts by name, or by most recently changed first with unrecorded places last', () => {
    expect(arrangeFavorites(favs, track, 'all', 'name').map((p) => p.id)).toEqual(['a', 'b', 'c'])
    expect(arrangeFavorites(favs, track, 'all', 'updated').map((p) => p.id)).toEqual(['c', 'b', 'a'])
  })
})
