import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { deleteTracking, listTracking, saveTracking } from '../data/db'
import { onSavedDataChanged } from '../data/savedData'
import { DEFAULT_STATUS, type Tracking } from '../data/tracking'
import { TrackingContext } from './trackingContext'

/** Keeps the person's progress with each place in memory and in this browser's storage. */
export function TrackingProvider({ children }: { children: ReactNode }) {
  const [byId, setById] = useState<Map<string, Tracking>>(new Map())

  // Merge, don't replace: a change made while this read was in flight must not be overwritten by the older stored copy.
  const reload = useCallback(
    () =>
      listTracking()
        .then((list) => setById((prev) => new Map([...list.map((t) => [t.propertyId, t] as const), ...prev])))
        .catch(() => {}),
    [],
  )
  useEffect(() => {
    void reload()
    return onSavedDataChanged(() => void reload())
  }, [reload])

  const setProgress = useCallback((propertyId: string, status: string, date: string) => {
    setById((prev) => {
      const next = new Map(prev)
      if (status === DEFAULT_STATUS && date === '') {
        next.delete(propertyId)
        void deleteTracking(propertyId).catch(() => {})
      } else {
        const t: Tracking = { propertyId, status, date, updatedAt: Date.now() }
        next.set(propertyId, t)
        void saveTracking(t).catch(() => {})
      }
      return next
    })
  }, [])

  const value = useMemo(() => ({ byId, setProgress, reload }), [byId, setProgress, reload])
  return <TrackingContext.Provider value={value}>{children}</TrackingContext.Provider>
}
