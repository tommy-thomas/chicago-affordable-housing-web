import type { Property } from '../types'

export type SortKey = 'nearest' | 'name' | 'units' | 'units-asc'

/** The ways to sort the list. What each is called is in the messages, in each language. */
export const SORT_KEYS: readonly SortKey[] = ['nearest', 'name', 'units', 'units-asc']

export function parseSort(value: string | null): SortKey | null {
  return SORT_KEYS.includes(value as SortKey) ? (value as SortKey) : null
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
