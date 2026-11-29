import { useId } from 'react'
import type { NearMeStatus } from '../hooks/useNearMe'

interface Props {
  query: string
  onQuery: (query: string) => void
  nearMeStatus: NearMeStatus
  nearMeError: string | null
  onNearMe: () => void
  onClearNearMe: () => void
}

export function SearchBar({ query, onQuery, nearMeStatus, nearMeError, onNearMe, onClearNearMe }: Props) {
  const inputId = useId()
  const active = nearMeStatus === 'ready'
  const locating = nearMeStatus === 'locating'

  return (
    <div className="search">
      <div className="search-row" role="search">
        <label htmlFor={inputId} className="sr-only">
          Search by name, address or zip code
        </label>
        <input
          id={inputId}
          type="search"
          className="search-input"
          value={query}
          placeholder="Search name, address or zip"
          autoComplete="off"
          onChange={(e) => onQuery(e.target.value)}
        />
        <button
          type="button"
          className="near-me"
          aria-pressed={active}
          disabled={locating}
          onClick={active ? onClearNearMe : onNearMe}
        >
          {locating ? 'Locating…' : active ? 'Near me ✓' : 'Near me'}
        </button>
      </div>
      {active && (
        <p className="muted" role="status">
          Sorted by distance from your location. Your location stays on this device and is never saved or sent.
        </p>
      )}
      {nearMeError && (
        <p role="alert" className="error-text">
          {nearMeError}
        </p>
      )}
    </div>
  )
}
