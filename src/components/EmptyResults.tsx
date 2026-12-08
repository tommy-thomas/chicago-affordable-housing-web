import { useT } from '../i18n/useLanguage'

interface Props {
  /** The search and filters match nothing at all. */
  nothingMatches: boolean
  /** Whether there is anything to reset (a filter, a group, a community or some search text). */
  canReset: boolean
  onReset: () => void
  /** The list is limited to a map area, and the area is empty even though other places match. */
  areaActive: boolean
  onShowAll: () => void
}

/** Where the list or table goes when there is nothing to show: says why, and the one thing to do about it. */
export function EmptyResults({ nothingMatches, canReset, onReset, areaActive, onShowAll }: Props) {
  const t = useT()
  if (nothingMatches) {
    return (
      <div className="empty empty-results">
        <p>{t.results.nothingMatches}</p>
        {canReset && (
          <button type="button" onClick={onReset}>
            {t.results.resetAll}
          </button>
        )}
      </div>
    )
  }
  if (areaActive) {
    return (
      <div className="empty empty-results">
        <p>{t.results.areaEmpty}</p>
        <button type="button" onClick={onShowAll}>
          {t.results.showAllProperties}
        </button>
      </div>
    )
  }
  return <p className="empty">{t.results.noResults}</p>
}
