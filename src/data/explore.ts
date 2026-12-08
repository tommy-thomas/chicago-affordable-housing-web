import type { Messages } from '../i18n/en'
import type { Filters, Property } from '../types'
import { applyFilters, filtersToParams, uniqueSorted } from './filters'
import { boundsKey, inBounds, rankByDistance, type Bounds, type LatLng } from './geo'
import { parseSort, sortProperties, type SortKey } from './sort'
import { parseTableSort, sortByColumn, tableSortFromList, tableSortToParam, type TableSort } from './tableSort'

/** Why the list is empty, if it is. */
export type EmptyState = 'none' | 'nothing-matches' | 'area-empty'

/** What is said, along with the count, for a screen reader, when there is nothing to show. */
export function emptyMessage(state: EmptyState, t: Messages): string {
  return state === 'nothing-matches' ? t.results.nothingMatches : state === 'area-empty' ? t.results.areaEmpty : ''
}

export interface ResultsInput {
  properties: Property[]
  filters: Filters
  /** Where the person is, if they asked for "Near me". Never stored anywhere. */
  location: LatLng | null
  /** The limit set by "Search this area", if any. */
  area: Bounds | null
  /** The table has no map to move, so a map area does not apply to it. */
  table: boolean
  /** The raw `sort` and `tsort` values from the address. */
  sortParam: string | null
  tsortParam: string | null
  /** The type's name as the reader sees it (for ordering the Type column). */
  typeLabel?: (type: string) => string
}

export interface Results {
  /** Everything the search and filters allow (what the map shows). */
  filtered: Property[]
  /** Miles from the person, by property id, when their location is known. */
  distances: Map<string, number> | undefined
  /** The order the list is in. */
  sortKey: SortKey
  /** What the list shows: the filtered places inside the map area, in order. */
  shown: Property[]
  /** The table's own order. Until a column is chosen it follows the list's order. */
  tableSort: TableSort
  tableRows: Property[]
  /** Whichever order is on screen: the table's, or the list's. Previous and Next follow it. */
  ordered: Property[]
  emptyState: EmptyState
}

/**
 * Works out what the Explore page shows from the full list and the settings in the address. No React in here, so every
 * rule (what "Nearest" does without a location, what a map area does in the table, why the list is empty) can be tested
 * on its own.
 */
export function deriveResults({ properties, filters, location, area, table, sortParam, tsortParam, typeLabel }: ResultsInput): Results {
  const filtered = applyFilters(properties, filters)
  const distances = location ? new Map(rankByDistance(filtered, location).map((r) => [r.property.id, r.miles])) : undefined
  const areaApplies = area !== null && !table
  const inArea = areaApplies ? filtered.filter((p) => inBounds(p, area)) : filtered

  // With a location, nearest first is the natural default; otherwise A-Z. Choosing a sort overrides it, except that
  // "nearest" means nothing without a location.
  const requestedSort = parseSort(sortParam)
  const sortKey: SortKey = requestedSort && (requestedSort !== 'nearest' || distances) ? requestedSort : distances ? 'nearest' : 'name'
  const shown = sortProperties(inArea, sortKey, distances)

  const requestedTableSort = parseTableSort(tsortParam)
  const tableSort: TableSort =
    requestedTableSort && (requestedTableSort.column !== 'distance' || distances) ? requestedTableSort : tableSortFromList(sortKey)
  const tableRows = table ? sortByColumn(shown, tableSort, distances, typeLabel) : shown

  const emptyState: EmptyState = shown.length > 0 ? 'none' : filtered.length === 0 ? 'nothing-matches' : 'area-empty'
  return { filtered, distances, sortKey, shown, tableSort, tableRows, ordered: table ? tableRows : shown, emptyState }
}

/** The choices for the property-type chips and the Community box. */
export function filterOptions(properties: Property[]): { types: string[]; communities: string[] } {
  return {
    types: uniqueSorted(properties.map((p) => p.propertyType)),
    communities: uniqueSorted(properties.map((p) => p.communityArea)),
  }
}

/** Where the open property is on the map, or null if it is not found or has no location. */
export function openPoint(properties: Property[], openId: string | undefined): { id: string; lat: number; lng: number } | null {
  const p = openId === undefined ? undefined : properties.find((x) => x.id === openId)
  return p && p.lat !== null && p.lng !== null ? { id: p.id, lat: p.lat, lng: p.lng } : null
}

/** The places before and after the open one in the order on screen, for Previous and Next. */
export function neighborsOf(ordered: Property[], openId: string | undefined): { previous?: Property; next?: Property } {
  const i = openId === undefined ? -1 : ordered.findIndex((x) => x.id === openId)
  return i < 0 ? {} : { previous: ordered[i - 1], next: ordered[i + 1] }
}

/**
 * What makes one list different from another. `scroll` names the list for remembering where you were: a new search,
 * filter, sort, map area or view starts at the top. `batches` is the same plus the table's sort, so re-sorting the table
 * starts again from the first 100 rows. The table's sort is deliberately not part of `scroll`, as before: re-sorting
 * does not send the scrolled table back to the top.
 */
export function listKeys(input: { filters: Filters; sortKey: SortKey; area: Bounds | null; view: string; tableSort: TableSort }): {
  scroll: string
  batches: string
} {
  const scroll = `${filtersToParams(input.filters).toString()}|${input.sortKey}|${input.area ? boundsKey(input.area) : ''}|${input.view}`
  return { scroll, batches: `${scroll}|${input.view === 'table' ? tableSortToParam(input.tableSort) : ''}` }
}
