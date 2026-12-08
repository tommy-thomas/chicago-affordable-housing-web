import { useId, type ReactNode } from 'react'
import type { NearMeError, NearMeStatus } from '../hooks/useNearMe'
import { useT } from '../i18n/useLanguage'

interface Props {
  query: string
  onQuery: (query: string) => void
  nearMeStatus: NearMeStatus
  nearMeError: NearMeError | null
  onNearMe: () => void
  onClearNearMe: () => void
  /** "list" sits under the Sort by menu: the box takes a full line, then Near me and anything in `children`. */
  variant?: 'top' | 'list'
  children?: ReactNode
}

export function SearchBar({ query, onQuery, nearMeStatus, nearMeError, onNearMe, onClearNearMe, variant = 'top', children }: Props) {
  const t = useT()
  const inputId = useId()
  const active = nearMeStatus === 'ready'
  const locating = nearMeStatus === 'locating'

  return (
    <div className={`search${variant === 'list' ? ' search-list' : ''}`}>
      <div className="search-row" role="search">
        <label htmlFor={inputId} className="sr-only">
          {t.search.label}
        </label>
        <input
          id={inputId}
          type="search"
          className="search-input"
          value={query}
          placeholder={t.search.placeholder}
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
          {locating ? t.search.locating : active ? t.search.nearMeOn : t.search.nearMe}
        </button>
        {children}
      </div>
      {active && (
        <p className="muted" role="status">
          {t.search.sortedByDistance}
        </p>
      )}
      {nearMeError && (
        <p role="alert" className="error-text">
          {t.search.errors[nearMeError]}
        </p>
      )}
    </div>
  )
}
