import { useId, type ReactNode } from 'react'
import { SORT_KEYS, type SortKey } from '../data/sort'
import { useT } from '../i18n/useLanguage'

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
  const t = useT()
  const selectId = useId()
  const options = SORT_KEYS.filter((k) => k !== 'nearest' || canSortByDistance)

  return (
    <div className="list-head">
      <h2 className="list-title">{areaActive ? t.results.inMapArea(count) : t.count.properties(count)}</h2>
      {areaActive && (
        <button type="button" onClick={onShowAll}>
          {t.results.showAll}
        </button>
      )}
      <div className="sort">
        <label htmlFor={selectId}>{t.sort.label}</label>
        <select id={selectId} value={sort} onChange={(e) => onSort(e.target.value as SortKey)}>
          {options.map((k) => (
            <option key={k} value={k}>
              {t.sort[k]}
            </option>
          ))}
        </select>
      </div>
      {children && <div className="list-head-extra">{children}</div>}
    </div>
  )
}
