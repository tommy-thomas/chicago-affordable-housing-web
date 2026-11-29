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
  if (canSearch) {
    return (
      <button type="button" className="area-control" onClick={onSearch}>
        Search this area
      </button>
    )
  }
  if (active) {
    return (
      <div className="area-control area-active" role="group" aria-label="Map area filter">
        <span>{count} in this area</span>
        <button type="button" onClick={onClear}>
          Show all
        </button>
      </div>
    )
  }
  return null
}
