import type { Messages } from '../i18n/en'
import type { Property } from '../types'
import type { SortKey } from './sort'

export type Column = 'name' | 'address' | 'community' | 'type' | 'units' | 'distance'

/** "Sorted by Units, descending." for a screen reader, in the reader's language. */
export function sortAnnouncement({ column, dir }: { column: Column; dir: Direction }, t: Messages): string {
  return t.table.sorted(t.columns[column], dir)
}
export type Direction = 'asc' | 'desc'
export interface TableSort {
  column: Column
  dir: Direction
}

const COLUMNS: Column[] = ['name', 'address', 'community', 'type', 'units', 'distance']

/** "units:desc" from the address, or null if it is missing or not one we know. */
export function parseTableSort(value: string | null): TableSort | null {
  const [column, dir] = (value ?? '').split(':')
  return (COLUMNS as string[]).includes(column) && (dir === 'asc' || dir === 'desc') ? { column: column as Column, dir } : null
}

export function tableSortToParam(s: TableSort): string {
  return `${s.column}:${s.dir}`
}

/** Where the table starts: the order the list was in, so switching views keeps the same order. */
export function tableSortFromList(key: SortKey): TableSort {
  switch (key) {
    case 'units':
      return { column: 'units', dir: 'desc' }
    case 'units-asc':
      return { column: 'units', dir: 'asc' }
    case 'nearest':
      return { column: 'distance', dir: 'asc' }
    default:
      return { column: 'name', dir: 'asc' }
  }
}

/** Clicking a column: the same column flips direction; a new one starts ascending (numbers start with the most). */
export function nextTableSort(current: TableSort, column: Column): TableSort {
  if (current.column === column) return { column, dir: current.dir === 'asc' ? 'desc' : 'asc' }
  return { column, dir: column === 'units' ? 'desc' : 'asc' }
}

const text = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

/** A new array, sorted by the column. Ties fall back to name so the order is stable. */
export function sortByColumn(
  properties: Property[],
  { column, dir }: TableSort,
  distances?: Map<string, number>,
  /** The type's name as the reader sees it, so the Type column is in order by what is shown. */
  typeLabel: (type: string) => string = (type) => type,
): Property[] {
  const sign = dir === 'asc' ? 1 : -1
  const value = (p: Property) => (distances?.get(p.id) ?? Number.POSITIVE_INFINITY)
  const compare = (a: Property, b: Property): number => {
    switch (column) {
      case 'address':
        return text(a.address, b.address)
      case 'community':
        return text(a.communityArea, b.communityArea)
      case 'type':
        return text(typeLabel(a.propertyType), typeLabel(b.propertyType))
      case 'units':
        return a.units - b.units
      case 'distance':
        return value(a) - value(b)
      default:
        return text(a.name, b.name)
    }
  }
  return [...properties].sort((a, b) => sign * compare(a, b) || text(a.name, b.name))
}
