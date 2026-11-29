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
  if (nothingMatches) {
    return (
      <div className="empty empty-results" role="status">
        <p>No properties match your search and filters.</p>
        {canReset && (
          <button type="button" onClick={onReset}>
            Reset search and filters
          </button>
        )}
      </div>
    )
  }
  if (areaActive) {
    return (
      <div className="empty empty-results" role="status">
        <p>No properties in this map area.</p>
        <button type="button" onClick={onShowAll}>
          Show all properties
        </button>
      </div>
    )
  }
  return <p className="empty">No results</p>
}
