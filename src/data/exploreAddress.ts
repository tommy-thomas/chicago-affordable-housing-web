import type { Filters } from '../types'
import { filtersToParams } from './filters'
import { formatArea, type Bounds } from './geo'
import type { SortKey } from './sort'
import { tableSortToParam, type TableSort } from './tableSort'

/**
 * How the Explore page keeps its settings in the address: the view, filters, sort, table sort and map area. Each function
 * takes the current address and returns the next one, never changing the one it was given, so every rule (what a new
 * search keeps, what it drops) can be tested without a page.
 */

export type View = 'map' | 'list' | 'table'

/**
 * Which view the address asks for. The table is for larger screens, so a phone that opens a table link gets the map.
 */
export function readView(params: URLSearchParams, phone: boolean): View {
  const asked = params.get('view')
  if (asked === 'table' && !phone) return 'table'
  return asked === 'list' ? 'list' : 'map'
}

/**
 * A new search or filter. It replaces the filters and drops the map area (a new search starts over), and keeps what the
 * person chose about how to look at the results: the list or table view (not the map, which is the default), the sort,
 * and the table's sort.
 */
export function withFilters(params: URLSearchParams, next: Filters, view: View): URLSearchParams {
  const p = filtersToParams(next)
  if (view === 'list' || view === 'table') p.set('view', view)
  const sort = params.get('sort')
  if (sort) p.set('sort', sort)
  const tsort = params.get('tsort')
  if (tsort) p.set('tsort', tsort)
  return p
}

export function withSort(params: URLSearchParams, sort: SortKey): URLSearchParams {
  const p = new URLSearchParams(params)
  p.set('sort', sort)
  return p
}

export function withTableSort(params: URLSearchParams, next: TableSort): URLSearchParams {
  const p = new URLSearchParams(params)
  p.set('tsort', tableSortToParam(next))
  return p
}

/** Larger screens: the map and list together (the default, so no `view`), or the table. */
export function withLayout(params: URLSearchParams, layout: 'panes' | 'table'): URLSearchParams {
  const p = new URLSearchParams(params)
  if (layout === 'table') p.set('view', 'table')
  else p.delete('view')
  return p
}

/** Phones: the Map or the List (Map is the default, so no `view`). */
export function withView(params: URLSearchParams, view: 'map' | 'list'): URLSearchParams {
  const p = new URLSearchParams(params)
  if (view === 'list') p.set('view', 'list')
  else p.delete('view')
  return p
}

/** The map area, or none. Everything else in the address stays. */
export function withArea(params: URLSearchParams, area: Bounds | null): URLSearchParams {
  const p = new URLSearchParams(params)
  if (area) p.set('area', formatArea(area))
  else p.delete('area')
  return p
}
