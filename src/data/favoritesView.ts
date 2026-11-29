import type { Property } from '../types'
import { DEFAULT_STATUS, type Tracking } from './tracking'

export type FavoritesSort = 'name' | 'updated'
/** "all" or a status id. Places with no record count as "Interested". */
export type StatusFilter = string

const byName = (a: Property, b: Property) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })

/** The saved places, narrowed to one status if asked, and ordered by name or by when progress was last changed. */
export function arrangeFavorites(
  favorites: Property[],
  tracking: Map<string, Tracking>,
  status: StatusFilter,
  sort: FavoritesSort,
): Property[] {
  const statusOf = (p: Property) => tracking.get(p.id)?.status ?? DEFAULT_STATUS
  const kept = status === 'all' ? [...favorites] : favorites.filter((p) => statusOf(p) === status)
  if (sort === 'updated') {
    // Places the person has recorded progress for come first, newest change first; the rest follow by name.
    return kept.sort((a, b) => (tracking.get(b.id)?.updatedAt ?? 0) - (tracking.get(a.id)?.updatedAt ?? 0) || byName(a, b))
  }
  return kept.sort(byName)
}

/** How many saved places have each status, for the filter's labels. */
export function countByStatus(favorites: Property[], tracking: Map<string, Tracking>): Map<string, number> {
  const counts = new Map<string, number>()
  for (const p of favorites) {
    const s = tracking.get(p.id)?.status ?? DEFAULT_STATUS
    counts.set(s, (counts.get(s) ?? 0) + 1)
  }
  return counts
}
