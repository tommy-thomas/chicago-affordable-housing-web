import type { ReactNode } from 'react'
import { formatMiles } from '../data/geo'
import { nextTableSort, type Column, type TableSort } from '../data/tableSort'
import type { Property } from '../types'
import { useT } from '../i18n/useLanguage'
import { PhoneLink } from './PhoneLink'
import { PropertyLink } from './PropertyLink'
import { TypeBadge } from './TypeBadge'

interface Props {
  properties: Property[]
  sort: TableSort
  onSort: (next: TableSort) => void
  /** Miles from the person, keyed by property id; present only when "Near me" is on. */
  distances?: Map<string, number>
  /** The property whose details are open. */
  selectedId?: string
  /** What to show when there are no rows. */
  empty?: ReactNode
}

/** A real table for comparing properties side by side. Column headings sort it, and say so to screen readers. */
export function PropertyTable({ properties, sort, onSort, distances, selectedId, empty }: Props) {
  const t = useT()
  const columns: Column[] = distances ? ['distance', 'name', 'address', 'community', 'type', 'units'] : ['name', 'address', 'community', 'type', 'units']
  const heading = (column: Column) => {
    const active = sort.column === column
    return (
      <th key={column} scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined} className={`col-${column}`}>
        <button type="button" className="th-sort" onClick={() => onSort(nextTableSort(sort, column))}>
          {t.columns[column]}
          <span aria-hidden="true">{active ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}</span>
        </button>
      </th>
    )
  }
  if (properties.length === 0) return <>{empty ?? <p className="empty">{t.results.noResults}</p>}</>
  return (
    <table className="property-table">
      <caption className="sr-only">{t.table.caption}</caption>
      <thead>
        <tr>
          {columns.map(heading)}
          <th scope="col" className="th-plain">{t.table.phone}</th>
          <th scope="col" className="th-plain">{t.table.management}</th>
        </tr>
      </thead>
      <tbody>
        {properties.map((p) => (
          <tr key={p.id} data-property-id={p.id} className={p.id === selectedId ? 'is-selected' : undefined}>
            {distances && <td className="col-distance">{distances.has(p.id) ? formatMiles(distances.get(p.id) as number) : ''}</td>}
            <th scope="row" className="col-name">
              <PropertyLink id={p.id} className="property-link">
                {p.name}
              </PropertyLink>
            </th>
            <td>{p.address}</td>
            <td>{p.communityArea}</td>
            <td>
              <TypeBadge type={p.propertyType} />
            </td>
            <td className="col-units">{p.units}</td>
            <td>
              <PhoneLink phone={p.phone} />
            </td>
            <td>{p.managementCompany || '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
