import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useNearMeState as useNearMe } from './useNearMe'

type Success = (pos: { coords: { latitude: number; longitude: number } }) => void
type Failure = (err: { code: number }) => void

function stubGeolocation(impl: (ok: Success, fail: Failure, options: PositionOptions) => void) {
  const getCurrentPosition = vi.fn(impl)
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true })
  return getCurrentPosition
}

afterEach(() => {
  Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true })
  localStorage.clear()
  sessionStorage.clear()
})

describe('useNearMe', () => {
  it('starts idle and does not ask for location until requested', () => {
    const spy = stubGeolocation(() => {})
    const { result } = renderHook(() => useNearMe())
    expect(result.current.status).toBe('idle')
    expect(spy).not.toHaveBeenCalled()
  })

  it('reports locating, then the position on success', () => {
    let succeed!: Success
    stubGeolocation((ok) => (succeed = ok))
    const { result } = renderHook(() => useNearMe())
    act(() => result.current.request())
    expect(result.current.status).toBe('locating')
    act(() => succeed({ coords: { latitude: 41.9, longitude: -87.7 } }))
    expect(result.current.status).toBe('ready')
    expect(result.current.location).toEqual({ lat: 41.9, lng: -87.7 })
  })

  it('asks for low-accuracy, cached-friendly, time-limited positions', () => {
    const spy = stubGeolocation(() => {})
    const { result } = renderHook(() => useNearMe())
    act(() => result.current.request())
    expect(spy.mock.calls[0][2]).toMatchObject({ enableHighAccuracy: false, timeout: 10000 })
  })

  it.each([
    [1, /blocked/],
    [2, /couldn't be determined/],
    [3, /took too long/],
    [99, /couldn't be determined/],
  ])('explains error code %s in plain words', (code, message) => {
    stubGeolocation((_ok, fail) => fail({ code }))
    const { result } = renderHook(() => useNearMe())
    act(() => result.current.request())
    expect(result.current.status).toBe('error')
    expect(result.current.error).toMatch(message)
    expect(result.current.location).toBeNull()
  })

  it('explains when the browser has no location support', () => {
    const { result } = renderHook(() => useNearMe())
    act(() => result.current.request())
    expect(result.current.status).toBe('error')
    expect(result.current.error).toMatch(/does not support location/)
  })

  it('clears the position', () => {
    stubGeolocation((ok) => ok({ coords: { latitude: 1, longitude: 2 } }))
    const { result } = renderHook(() => useNearMe())
    act(() => result.current.request())
    expect(result.current.location).not.toBeNull()
    act(() => result.current.clear())
    expect(result.current.status).toBe('idle')
    expect(result.current.location).toBeNull()
  })

  it('never writes the position to storage or the URL', () => {
    stubGeolocation((ok) => ok({ coords: { latitude: 41.9123, longitude: -87.7456 } }))
    const { result } = renderHook(() => useNearMe())
    act(() => result.current.request())
    expect(result.current.status).toBe('ready')
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
    expect(window.location.href).not.toMatch(/41\.91|87\.74/)
  })
})
