import { useCallback, useState } from 'react'
import { AREA_TOLERANCE, sameBounds, type Bounds } from '../data/geo'

/**
 * "Search this area" state. Moving the map only records where it is; the list does not change until the person
 * asks, so it never jumps around while they pan. The chosen area itself lives in the address (so it survives a
 * refresh and can be shared): the page passes it in and says how to change it.
 */
export function useMapArea(area: Bounds | null, setArea: (area: Bounds | null) => void) {
  const [viewport, setViewport] = useState<Bounds | null>(null)

  const canSearchArea = viewport !== null && !(area !== null && sameBounds(area, viewport, AREA_TOLERANCE))
  const applyArea = useCallback(() => {
    if (viewport) setArea(viewport)
  }, [viewport, setArea])
  /** Forget the pending offer only (the area itself is being changed some other way). */
  const resetViewport = useCallback(() => setViewport(null), [])
  const clearArea = useCallback(() => {
    setArea(null)
    setViewport(null)
  }, [setArea])
  const onUserMove = useCallback((bounds: Bounds) => setViewport(bounds), [])

  return { area, canSearchArea, applyArea, clearArea, resetViewport, onUserMove }
}
