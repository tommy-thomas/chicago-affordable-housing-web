import { act, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import type { Bounds } from '../data/geo'
import { useMapArea } from './useMapArea'

const a = { south: 1, west: 2, north: 3, east: 4 }
const b = { south: 1.5, west: 2.5, north: 3.5, east: 4.5 }

// The page keeps the area in the address; a bit of state stands in for that here.
function setup(initial: Bounds | null = null) {
  return renderHook(() => {
    const [area, setArea] = useState<Bounds | null>(initial)
    return useMapArea(area, setArea)
  })
}

describe('useMapArea', () => {
  it('starts with nothing to search and no area', () => {
    const { result } = setup()
    expect(result.current.canSearchArea).toBe(false)
    expect(result.current.area).toBeNull()
  })

  it('offers to search after the map is moved, but does not change the area on its own', () => {
    const { result } = setup()
    act(() => result.current.onUserMove(a))
    expect(result.current.canSearchArea).toBe(true)
    expect(result.current.area).toBeNull()
  })

  it('applies the area and then stops offering until the map moves again', () => {
    const { result } = setup()
    act(() => result.current.onUserMove(a))
    act(() => result.current.applyArea())
    expect(result.current.area).toEqual(a)
    expect(result.current.canSearchArea).toBe(false)
    act(() => result.current.onUserMove(b))
    expect(result.current.canSearchArea).toBe(true)
    expect(result.current.area).toEqual(a)
  })

  it('does not offer again for a move of a few metres, such as the rounding of the address', () => {
    const { result } = setup(a)
    act(() => result.current.onUserMove({ ...a, south: a.south + 0.00001 }))
    expect(result.current.canSearchArea).toBe(false)
  })

  it('does nothing when asked to apply before the map has moved', () => {
    const { result } = setup()
    act(() => result.current.applyArea())
    expect(result.current.area).toBeNull()
  })

  it('clears both the area and the pending offer', () => {
    const { result } = setup()
    act(() => result.current.onUserMove(a))
    act(() => result.current.applyArea())
    act(() => result.current.onUserMove(b))
    act(() => result.current.clearArea())
    expect(result.current.area).toBeNull()
    expect(result.current.canSearchArea).toBe(false)
  })

  it('can forget the pending offer without touching the area', () => {
    const { result } = setup(a)
    act(() => result.current.onUserMove(b))
    act(() => result.current.resetViewport())
    expect(result.current.canSearchArea).toBe(false)
    expect(result.current.area).toEqual(a)
  })
})
