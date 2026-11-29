import { useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterPanel } from '../components/FilterPanel'
import { SearchBar } from '../components/SearchBar'
import { PropertyList } from '../components/PropertyList'
import { PropertyMap } from '../components/PropertyMap'
import { rankByDistance } from '../data/geo'
import { applyFilters, filtersToParams, parseFilters, uniqueSorted } from '../data/filters'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useNearMe } from '../hooks/useNearMe'
import { useProperties } from '../hooks/useProperties'
import type { Filters } from '../types'

export function ExplorePage() {
  const { data, isPending, error, refetch } = useProperties()
  useDocumentTitle('Find affordable housing')
  const listRef = useRef<HTMLDivElement>(null)
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'list' ? 'list' : 'map'
  const filters = useMemo(() => parseFilters(params), [params])

  const properties = useMemo(() => data ?? [], [data])
  const filtered = useMemo(() => applyFilters(properties, filters), [properties, filters])
  const nearMe = useNearMe()
  // With a location, show the nearest first. The location itself is never stored or put in the URL.
  const ranked = useMemo(() => (nearMe.location ? rankByDistance(filtered, nearMe.location) : null), [filtered, nearMe.location])
  const shown = useMemo(() => (ranked ? ranked.map((r) => r.property) : filtered), [ranked, filtered])
  const distances = useMemo(() => (ranked ? new Map(ranked.map((r) => [r.property.id, r.miles])) : undefined), [ranked])
  const types = useMemo(() => uniqueSorted(properties.map((p) => p.propertyType)), [properties])
  const communities = useMemo(() => uniqueSorted(properties.map((p) => p.communityArea)), [properties])

  const update = (next: Filters) => {
    const p = filtersToParams(next)
    if (view === 'list') p.set('view', 'list')
    setParams(p, { replace: true })
  }
  const setView = (v: 'map' | 'list') => {
    const p = new URLSearchParams(params)
    if (v === 'list') p.set('view', 'list')
    else p.delete('view')
    setParams(p, { replace: true })
  }

  if (isPending) return <p className="status" role="status">Loading locations…</p>
  if (error)
    return (
      <div className="status" role="alert">
        <p>Could not load housing data: {error.message}</p>
        <button type="button" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    )

  return (
    <div className={`explore view-${view}`}>
      <h1 className="sr-only">Find affordable rental housing in Chicago</h1>
      <div className="view-toggle" role="group" aria-label="View">
        <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
          Map
        </button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
          List
        </button>
      </div>
      <SearchBar
        query={filters.query}
        onQuery={(query) => update({ ...filters, query })}
        nearMeStatus={nearMe.status}
        nearMeError={nearMe.error}
        onNearMe={nearMe.request}
        onClearNearMe={nearMe.clear}
      />
      <FilterPanel
        filters={filters}
        types={types}
        communities={communities}
        count={shown.length}
        total={properties.length}
        onChange={update}
      />
      <div className="panes">
        {/* The map adds many keyboard stops; let keyboard users jump past it to the same results as a list. */}
        <a
          href="#results"
          className="skip-link skip-map"
          onClick={(e) => {
            e.preventDefault()
            listRef.current?.focus()
          }}
        >
          Skip the map and go to the list
        </a>
        <div className="pane pane-map">
          <PropertyMap properties={shown} userLocation={nearMe.location} />
        </div>
        <div className="pane pane-list" id="results" ref={listRef} tabIndex={-1}>
          <PropertyList properties={shown} distances={distances} />
        </div>
      </div>
    </div>
  )
}
