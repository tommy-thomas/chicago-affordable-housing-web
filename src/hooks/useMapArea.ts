import { useCallback, useState } from 'react'
import { sameBounds, type Bounds } from '../data/geo'

/**
 * "Search this area" state. Moving the map only records where it is; the list does not change until the person
 * asks, so it never jumps around while they pan.
 */
export function useMapArea() {
  const [viewport, setViewport] = useState<Bounds | null>(null)
  const [area, setArea] = useState<Bounds | null>(null)

  const canSearchArea = viewport !== null && !(area !== null && sameBounds(area, viewport))
  const applyArea = useCallback(() => {
    if (viewport) setArea(viewport)
  }, [viewport])
  const clearArea = useCallback(() => {
    setArea(null)
    setViewport(null)
  }, [])
  const onUserMove = useCallback((bounds: Bounds) => setViewport(bounds), [])

  return { area, canSearchArea, applyArea, clearArea, onUserMove }
}
