import { describe, expect, it } from 'vitest'
import { PAGE_SIZE, visibleCount } from './paging'

describe('visibleCount', () => {
  it('starts with one batch, and adds one each time', () => {
    expect(visibleCount(0, -1, 598)).toBe(100)
    expect(visibleCount(100, -1, 598)).toBe(200)
    expect(visibleCount(500, -1, 598)).toBe(598)
  })
  it('never shows more than there is', () => {
    expect(visibleCount(0, -1, 40)).toBe(40)
    expect(visibleCount(0, -1, 0)).toBe(0)
  })
  it('includes the open property, rounding up to a whole batch so the numbers stay tidy', () => {
    expect(visibleCount(0, 99, 598)).toBe(100)
    expect(visibleCount(0, 100, 598)).toBe(200)
    expect(visibleCount(0, 450, 598)).toBe(500)
    expect(visibleCount(0, 597, 598)).toBe(598)
  })
  it('keeps what the person already revealed when the open property is nearer the top', () => {
    expect(visibleCount(300, 10, 598)).toBe(400)
  })
  it('uses 100 per batch', () => {
    expect(PAGE_SIZE).toBe(100)
  })
})
