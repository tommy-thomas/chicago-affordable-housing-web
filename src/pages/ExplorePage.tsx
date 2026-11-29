import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterPanel } from '../components/FilterPanel'
import { PropertyList } from '../components/PropertyList'
import { PropertyMap } from '../components/PropertyMap'
import { applyFilters, filtersToParams, parseFilters, uniqueSorted } from '../data/filters'
import { useProperties } from '../hooks/useProperties'
import type { Filters } from '../types'

export function ExplorePage() {
  const { data, isPending, error, refetch } = useProperties()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'list' ? 'list' : 'map'
  const filters = useMemo(() => parseFilters(params), [params])

  const properties = useMemo(() => data ?? [], [data])
  const filtered = useMemo(() => applyFilters(properties, filters), [properties, filters])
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
      <div className="view-toggle" role="group" aria-label="View">
        <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
          Map
        </button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
          List
        </button>
      </div>
      <FilterPanel
        filters={filters}
        types={types}
        communities={communities}
        count={filtered.length}
        total={properties.length}
        onChange={update}
      />
      <div className="panes">
        <div className="pane pane-map">
          <PropertyMap properties={filtered} />
        </div>
        <div className="pane pane-list">
          <PropertyList properties={filtered} />
        </div>
      </div>
    </div>
  )
}
