import { useT } from '../i18n/useLanguage'

interface Props {
  /** The map has moved since the list was last matched to it. */
  canSearch: boolean
  /** The list is currently limited to the map area. */
  active: boolean
  count: number
  onSearch: () => void
  onClear: () => void
}

/** Floats over the map: offers to match the list to what is on screen, or to go back to everything. */
export function AreaControl({ canSearch, active, count, onSearch, onClear }: Props) {
  const t = useT()
  if (canSearch) {
    return (
      <button type="button" className="area-control" onClick={onSearch}>
        {t.results.searchThisArea}
      </button>
    )
  }
  if (active) {
    return (
      <div className="area-control area-active" role="group" aria-label={t.results.mapAreaFilter}>
        <span>{t.results.inThisArea(count)}</span>
        <button type="button" onClick={onClear}>
          {t.results.showAll}
        </button>
      </div>
    )
  }
  return null
}
