import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useMapArea } from './useMapArea'

const a = { south: 1, west: 2, north: 3, east: 4 }
const b = { south: 1.5, west: 2.5, north: 3.5, east: 4.5 }

describe('useMapArea', () => {
  it('starts with nothing to search and no area', () => {
    const { result } = renderHook(() => useMapArea())
    expect(result.current.canSearchArea).toBe(false)
    expect(result.current.area).toBeNull()
  })

  it('offers to search after the map is moved, but does not change the area on its own', () => {
    const { result } = renderHook(() => useMapArea())
    act(() => result.current.onUserMove(a))
    expect(result.current.canSearchArea).toBe(true)
    expect(result.current.area).toBeNull()
  })

  it('applies the area and then stops offering until the map moves again', () => {
    const { result } = renderHook(() => useMapArea())
    act(() => result.current.onUserMove(a))
    act(() => result.current.applyArea())
    expect(result.current.area).toEqual(a)
    expect(result.current.canSearchArea).toBe(false)
    act(() => result.current.onUserMove(b))
    expect(result.current.canSearchArea).toBe(true)
    expect(result.current.area).toEqual(a)
  })

  it('does nothing when asked to apply before the map has moved', () => {
    const { result } = renderHook(() => useMapArea())
    act(() => result.current.applyArea())
    expect(result.current.area).toBeNull()
  })

  it('clears both the area and the pending offer', () => {
    const { result } = renderHook(() => useMapArea())
    act(() => result.current.onUserMove(a))
    act(() => result.current.applyArea())
    act(() => result.current.onUserMove(b))
    act(() => result.current.clearArea())
    expect(result.current.area).toBeNull()
    expect(result.current.canSearchArea).toBe(false)
  })
})
