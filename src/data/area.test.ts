import { describe, expect, it } from 'vitest'
import { formatArea, parseArea } from './geo'

describe('map area in the address', () => {
  it('writes a short south,west,north,east string and reads it back', () => {
    const box = { south: 41.80123456, west: -87.7, north: 41.95, east: -87.55 }
    const text = formatArea(box)
    expect(text).toBe('41.80123,-87.7,41.95,-87.55')
    expect(parseArea(text)).toEqual({ south: 41.80123, west: -87.7, north: 41.95, east: -87.55 })
  })

  it.each([
    ['nothing', null],
    ['empty', ''],
    ['too few numbers', '1,2,3'],
    ['too many numbers', '1,2,3,4,5'],
    ['not numbers', 'a,b,c,d'],
    ['a blank part', '1,,3,4'],
    ['turned inside out (south above north)', '42,-88,41,-87'],
    ['turned inside out (west right of east)', '41,-87,42,-88'],
    ['off the globe (latitude)', '-100,-88,41,-87'],
    ['off the globe (longitude)', '41,-200,42,-87'],
    ['infinite', 'Infinity,-88,42,-87'],
  ])('ignores %s', (_n, value) => {
    expect(parseArea(value)).toBeNull()
  })
})
