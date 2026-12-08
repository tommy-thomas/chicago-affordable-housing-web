import { createContext, useCallback, useContext, useState } from 'react'
import type { LatLng } from '../data/geo'

export type NearMeStatus = 'idle' | 'locating' | 'ready' | 'error'

/** Why finding the location failed. Said in the reader's language where it is shown. */
export type NearMeError = 'denied' | 'unavailable' | 'timeout' | 'unsupported'

interface State {
  status: NearMeStatus
  location: LatLng | null
  error: NearMeError | null
}

const IDLE: State = { status: 'idle', location: null, error: null }

const ERRORS: Record<number, NearMeError> = { 1: 'denied', 2: 'unavailable', 3: 'timeout' }

/**
 * Asks the browser for the user's position once, on request. The position is held in memory only:
 * it is never stored, put in the URL, or sent anywhere.
 */
export function useNearMeState() {
  const [state, setState] = useState<State>(IDLE)

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setState({ status: 'error', location: null, error: 'unsupported' })
      return
    }
    setState({ status: 'locating', location: null, error: null })
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setState({ status: 'ready', location: { lat: pos.coords.latitude, lng: pos.coords.longitude }, error: null }),
      (err) =>
        setState({ status: 'error', location: null, error: ERRORS[err.code] ?? 'unavailable' }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    )
  }, [])

  const clear = useCallback(() => setState(IDLE), [])

  return { ...state, request, clear }
}

export type NearMeValue = ReturnType<typeof useNearMeState>

/** Provided by NearMeProvider so the position survives moving between screens (it is still memory only). */
export const NearMeContext = createContext<NearMeValue | null>(null)

export function useNearMe(): NearMeValue {
  const value = useContext(NearMeContext)
  if (!value) throw new Error('useNearMe must be used inside NearMeProvider')
  return value
}
