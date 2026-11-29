import { useId, type ReactNode } from 'react'
import { pluralize } from '../data/format'
import { SORT_LABELS, type SortKey } from '../data/sort'

interface Props {
  count: number
  areaActive: boolean
  sort: SortKey
  /** Offer "Nearest" only when the person's location is known. */
  canSortByDistance: boolean
  onSort: (sort: SortKey) => void
  onShowAll: () => void
  /** Shown under the title and sort menu, pinned with them (the search box on larger screens). */
  children?: ReactNode
}

export function ListHeader({ count, areaActive, sort, canSortByDistance, onSort, onShowAll, children }: Props) {
  const selectId = useId()
  const options = (Object.keys(SORT_LABELS) as SortKey[]).filter((k) => k !== 'nearest' || canSortByDistance)

  return (
    <div className="list-head">
      <h2 className="list-title">{areaActive ? `${count} in this map area` : pluralize(count, 'property', 'properties')}</h2>
      {areaActive && (
        <button type="button" onClick={onShowAll}>
          Show all
        </button>
      )}
      <div className="sort">
        <label htmlFor={selectId}>Sort by</label>
        <select id={selectId} value={sort} onChange={(e) => onSort(e.target.value as SortKey)}>
          {options.map((k) => (
            <option key={k} value={k}>
              {SORT_LABELS[k]}
            </option>
          ))}
        </select>
      </div>
      {children && <div className="list-head-extra">{children}</div>}
    </div>
  )
}
