import { describe, expect, it } from 'vitest'
import { boundsKey, distanceMiles, formatMiles, inBounds, rankByDistance, sameBounds } from './geo'
import type { Property } from '../types'

const at = (id: string, lat: number | null, lng: number | null) => ({ id, lat, lng }) as Property

describe('distance', () => {
  it('is zero for the same point and symmetric', () => {
    const a = { lat: 41.88, lng: -87.63 }
    const b = { lat: 41.97, lng: -87.9 }
    expect(distanceMiles(a, a)).toBe(0)
    expect(distanceMiles(a, b)).toBeCloseTo(distanceMiles(b, a), 8)
  })

  it('measures one degree of latitude as about 69 miles', () => {
    expect(distanceMiles({ lat: 41, lng: -87 }, { lat: 42, lng: -87 })).toBeCloseTo(69.09, 1)
  })

  it('gives a sensible Chicago distance (downtown to O\'Hare is roughly 15 miles)', () => {
    const miles = distanceMiles({ lat: 41.8781, lng: -87.6298 }, { lat: 41.9742, lng: -87.9073 })
    expect(miles).toBeGreaterThan(14)
    expect(miles).toBeLessThan(17)
  })
})

describe('rankByDistance', () => {
  it('sorts nearest first and puts properties without coordinates last', () => {
    const from = { lat: 41.88, lng: -87.63 }
    const ranked = rankByDistance([at('far', 42.5, -87.6), at('none', null, null), at('near', 41.881, -87.631)], from)
    expect(ranked.map((r) => r.property.id)).toEqual(['near', 'far', 'none'])
    expect(ranked[2].miles).toBe(Number.POSITIVE_INFINITY)
  })

  it('does not change the order of the list it was given', () => {
    const input = [at('b', 42, -87), at('a', 41.9, -87.6)]
    rankByDistance(input, { lat: 41.9, lng: -87.6 })
    expect(input.map((p) => p.id)).toEqual(['b', 'a'])
  })
})

describe('formatMiles', () => {
  it.each([
    [0.04, '<0.1 mi'],
    [0.46, '0.5 mi'],
    [3.04, '3.0 mi'],
    [12.4, '12 mi'],
    [Number.POSITIVE_INFINITY, ''],
  ])('%s -> "%s"', (miles, text) => expect(formatMiles(miles)).toBe(text))
})

describe('map area helpers', () => {
  const box = { south: 41.8, west: -87.7, north: 41.9, east: -87.6 }

  it('says whether a property is inside the box, including on its edges', () => {
    expect(inBounds(at('in', 41.85, -87.65), box)).toBe(true)
    expect(inBounds(at('edge', 41.8, -87.7), box)).toBe(true)
    expect(inBounds(at('north', 41.95, -87.65), box)).toBe(false)
    expect(inBounds(at('west', 41.85, -87.8), box)).toBe(false)
  })

  it('never puts a property without coordinates inside', () => {
    expect(inBounds(at('none', null, null), box)).toBe(false)
  })

  it('compares boxes with a tolerance', () => {
    expect(sameBounds(box, { ...box })).toBe(true)
    expect(sameBounds(box, { ...box, north: box.north + 1e-9 })).toBe(true)
    expect(sameBounds(box, { ...box, north: box.north + 0.01 })).toBe(false)
  })

  it('gives equal boxes the same key and different boxes different keys', () => {
    expect(boundsKey(box)).toBe(boundsKey({ ...box }))
    expect(boundsKey(box)).not.toBe(boundsKey({ ...box, east: -87.5 }))
  })
})
