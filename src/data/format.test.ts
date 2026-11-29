import { describe, expect, it } from 'vitest'
import { pluralize } from './format'

describe('pluralize', () => {
  it.each([
    [0, '0 units'],
    [1, '1 unit'],
    [2, '2 units'],
    [534, '534 units'],
  ])('%s -> %s', (n, text) => expect(pluralize(n, 'unit')).toBe(text))

  it('accepts an irregular plural', () => {
    expect(pluralize(1, 'property', 'properties')).toBe('1 property')
    expect(pluralize(3, 'property', 'properties')).toBe('3 properties')
  })
})
