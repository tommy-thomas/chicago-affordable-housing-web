import { useId, type ReactNode } from 'react'
import type { NearMeStatus } from '../hooks/useNearMe'

interface Props {
  query: string
  onQuery: (query: string) => void
  nearMeStatus: NearMeStatus
  nearMeError: string | null
  onNearMe: () => void
  onClearNearMe: () => void
  /** "list" sits under the Sort by menu: the box takes a full line, then Near me and anything in `children`. */
  variant?: 'top' | 'list'
  children?: ReactNode
}

export function SearchBar({ query, onQuery, nearMeStatus, nearMeError, onNearMe, onClearNearMe, variant = 'top', children }: Props) {
  const inputId = useId()
  const active = nearMeStatus === 'ready'
  const locating = nearMeStatus === 'locating'

  return (
    <div className={`search${variant === 'list' ? ' search-list' : ''}`}>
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
        {children}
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
