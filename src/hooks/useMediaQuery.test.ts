import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useMediaQuery } from './useMediaQuery'

const original = window.matchMedia
afterEach(() => {
  window.matchMedia = original
})

function stubMatchMedia(initial: boolean) {
  let matches = initial
  const listeners = new Set<() => void>()
  const queries: string[] = []
  window.matchMedia = vi.fn((query: string) => {
    queries.push(query)
    return {
      get matches() {
        return matches
      },
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    } as unknown as MediaQueryList
  }) as typeof window.matchMedia
  return {
    set(next: boolean) {
      matches = next
      listeners.forEach((fn) => fn())
    },
    listeners,
    queries,
  }
}

describe('useMediaQuery', () => {
  it('reports whether the query matches right now', () => {
    stubMatchMedia(true)
    expect(renderHook(() => useMediaQuery('(max-width: 899.98px)')).result.current).toBe(true)
    stubMatchMedia(false)
    expect(renderHook(() => useMediaQuery('(max-width: 899.98px)')).result.current).toBe(false)
  })

  it('asks the browser about the query it was given', () => {
    const stub = stubMatchMedia(false)
    renderHook(() => useMediaQuery('(max-width: 500px)'))
    expect(stub.queries).toContain('(max-width: 500px)')
  })

  it('updates when the match changes, for example when a phone is rotated', () => {
    const stub = stubMatchMedia(true)
    const { result } = renderHook(() => useMediaQuery('(max-width: 899.98px)'))
    expect(result.current).toBe(true)
    act(() => stub.set(false))
    expect(result.current).toBe(false)
    act(() => stub.set(true))
    expect(result.current).toBe(true)
  })

  it('stops listening when the component goes away', () => {
    const stub = stubMatchMedia(true)
    const { unmount } = renderHook(() => useMediaQuery('(max-width: 899.98px)'))
    expect(stub.listeners.size).toBe(1)
    unmount()
    expect(stub.listeners.size).toBe(0)
  })

  it('says no where the browser cannot answer (such as the test environment)', () => {
    // @ts-expect-error simulate a browser without matchMedia
    window.matchMedia = undefined
    expect(renderHook(() => useMediaQuery('(max-width: 899.98px)')).result.current).toBe(false)
  })
})
