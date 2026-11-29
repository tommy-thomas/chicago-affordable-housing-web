import { useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterPanel } from '../components/FilterPanel'
import { AreaControl } from '../components/AreaControl'
import { ListHeader } from '../components/ListHeader'
import { SearchBar } from '../components/SearchBar'
import { PropertyList } from '../components/PropertyList'
import { PropertyMap } from '../components/PropertyMap'
import { boundsKey, inBounds, rankByDistance } from '../data/geo'
import { parseSort, sortProperties, type SortKey } from '../data/sort'
import { applyFilters, filtersToParams, parseFilters, uniqueSorted } from '../data/filters'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useMapArea } from '../hooks/useMapArea'
import { useNearMe } from '../hooks/useNearMe'
import { useScrollMemory } from '../hooks/useScrollMemory'
import { useProperties } from '../hooks/useProperties'
import type { Filters } from '../types'

/** Matches the width below which the CSS stacks the map and list instead of showing them side by side. */
const PHONE_WIDTH = '(max-width: 899.98px)'

export function ExplorePage() {
  const { data, isPending, error, refetch } = useProperties()
  useDocumentTitle('Find affordable housing')
  const listRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLDivElement>(null)
  // On phones the list is not boxed in: it flows down the page, so the page is what scrolls.
  const phone = useMediaQuery(PHONE_WIDTH)
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'list' ? 'list' : 'map'
  const filters = useMemo(() => parseFilters(params), [params])

  const properties = useMemo(() => data ?? [], [data])
  const filtered = useMemo(() => applyFilters(properties, filters), [properties, filters])
  const nearMe = useNearMe()
  // The location itself is never stored or put in the URL.
  const distances = useMemo(
    () => (nearMe.location ? new Map(rankByDistance(filtered, nearMe.location).map((r) => [r.property.id, r.miles])) : undefined),
    [filtered, nearMe.location],
  )
  const { area, canSearchArea, applyArea, clearArea, onUserMove } = useMapArea()
  const inArea = useMemo(() => (area ? filtered.filter((p) => inBounds(p, area)) : filtered), [filtered, area])
  // With a location, nearest first is the natural default; otherwise A-Z. Choosing a sort overrides it.
  const requestedSort = parseSort(params.get('sort'))
  const sortKey: SortKey = requestedSort && (requestedSort !== 'nearest' || distances) ? requestedSort : distances ? 'nearest' : 'name'
  const shown = useMemo(() => sortProperties(inArea, sortKey, distances), [inArea, sortKey, distances])
  const types = useMemo(() => uniqueSorted(properties.map((p) => p.propertyType)), [properties])
  const communities = useMemo(() => uniqueSorted(properties.map((p) => p.communityArea)), [properties])

  // Back from a property returns to the same place in the list; a new search, filter or sort starts at the top.
  useScrollMemory(listRef, `${filtersToParams(filters).toString()}|${sortKey}|${area ? boundsKey(area) : ''}`, !isPending && !error, {
    scrollsWithPage: phone && view === 'list',
    stickyOffset: () => toggleRef.current?.offsetHeight ?? 0,
  })

  // Moving to a new location starts a new search, so drop any map-area limit.
  useEffect(() => {
    clearArea()
  }, [nearMe.location, clearArea])

  const withKept = (p: URLSearchParams) => {
    if (view === 'list') p.set('view', 'list')
    const sort = params.get('sort')
    if (sort) p.set('sort', sort)
    return p
  }
  const update = (next: Filters) => {
    clearArea()
    setParams(withKept(filtersToParams(next)), { replace: true })
  }
  const setSort = (sort: SortKey) => {
    const p = new URLSearchParams(params)
    p.set('sort', sort)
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
      <div className="view-toggle" role="group" aria-label="View" ref={toggleRef}>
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
          <PropertyMap properties={filtered} userLocation={nearMe.location} onUserMove={onUserMove} />
          <AreaControl canSearch={canSearchArea} active={area !== null} count={shown.length} onSearch={applyArea} onClear={clearArea} />
        </div>
        <div className="pane pane-list" id="results" ref={listRef} tabIndex={-1}>
          <ListHeader
            count={shown.length}
            areaActive={area !== null}
            sort={sortKey}
            canSortByDistance={distances !== undefined}
            onSort={setSort}
            onShowAll={clearArea}
          />
          <PropertyList properties={shown} distances={distances} />
        </div>
      </div>
    </div>
  )
}
