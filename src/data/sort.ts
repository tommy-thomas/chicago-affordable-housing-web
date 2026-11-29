import type { Property } from '../types'

export type SortKey = 'nearest' | 'name' | 'units' | 'units-asc'

export const SORT_LABELS: Record<SortKey, string> = {
  nearest: 'Nearest',
  name: 'Name (A–Z)',
  units: 'Most units',
  'units-asc': 'Fewest units',
}

export function parseSort(value: string | null): SortKey | null {
  return value !== null && value in SORT_LABELS ? (value as SortKey) : null
}

const byName = (a: Property, b: Property) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })

/** Returns a new, sorted array. "Nearest" needs distances; without them it falls back to name. */
export function sortProperties(properties: Property[], key: SortKey, distances?: Map<string, number>): Property[] {
  const list = [...properties]
  switch (key) {
    case 'units':
      return list.sort((a, b) => b.units - a.units || byName(a, b))
    case 'units-asc':
      return list.sort((a, b) => a.units - b.units || byName(a, b))
    case 'nearest':
      if (!distances) return list.sort(byName)
      return list.sort(
        (a, b) => (distances.get(a.id) ?? Number.POSITIVE_INFINITY) - (distances.get(b.id) ?? Number.POSITIVE_INFINITY) || byName(a, b),
      )
    default:
      return list.sort(byName)
  }
}
