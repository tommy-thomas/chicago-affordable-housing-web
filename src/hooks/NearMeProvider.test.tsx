import { act, render, renderHook, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NearMeProvider } from './NearMeProvider'
import { useNearMe } from './useNearMe'

function stubGeolocation() {
  const getCurrentPosition = vi.fn((ok: (p: { coords: { latitude: number; longitude: number } }) => void) =>
    ok({ coords: { latitude: 41.9, longitude: -87.7 } }),
  )
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true })
  return getCurrentPosition
}

afterEach(() => {
  Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true })
  localStorage.clear()
  sessionStorage.clear()
})

function Status() {
  const { status, location } = useNearMe()
  return <output data-testid="status">{status}:{location ? `${location.lat},${location.lng}` : 'none'}</output>
}

describe('NearMeProvider', () => {
  it('shares one position between components under the same provider', () => {
    stubGeolocation()
    const { result } = renderHook(
      () => ({ a: useNearMe(), b: useNearMe() }),
      { wrapper: NearMeProvider },
    )
    act(() => result.current.a.request())
    expect(result.current.b.status).toBe('ready')
    expect(result.current.b.location).toEqual({ lat: 41.9, lng: -87.7 })
  })

  it('keeps the position while one consumer unmounts and another mounts', () => {
    stubGeolocation()
    const shared = { request: () => {} }
    function Requester() {
      const { request } = useNearMe()
      useEffect(() => {
        shared.request = request
      })
      return null
    }
    function Page({ show }: { show: boolean }) {
      return (
        <NearMeProvider>
          <Requester />
          {show ? <Status /> : <p>away</p>}
        </NearMeProvider>
      )
    }
    const view = render(<Page show />)
    act(() => shared.request())
    expect(screen.getByTestId('status')).toHaveTextContent('ready')
    view.rerender(<Page show={false} />)
    expect(screen.queryByTestId('status')).toBeNull()
    view.rerender(<Page show />)
    expect(screen.getByTestId('status')).toHaveTextContent('ready:41.9,-87.7')
  })

  it('still never writes the position to storage', () => {
    stubGeolocation()
    const { result } = renderHook(() => useNearMe(), { wrapper: NearMeProvider })
    act(() => result.current.request())
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
  })

  it('refuses to be used without a provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useNearMe())).toThrow(/NearMeProvider/)
    spy.mockRestore()
  })
})
