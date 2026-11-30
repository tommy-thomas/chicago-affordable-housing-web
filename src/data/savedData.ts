import { useSyncExternalStore } from 'react'
import type { Property } from '../types'
import { listKnown, listSavedIds, putKnown, relinkIds } from './db'
import { knownFrom, planRelinks, type Known } from './relink'

/** A saved place that is no longer in the City's list under any name or address the app can match. */
export interface Orphan {
  propertyId: string
  name: string
  address: string
}

export interface ReconcileResult {
  relinked: number
  orphans: Orphan[]
}

/**
 * Called each time fresh data arrives from the City. Remembers the details of every saved place that is in the list
 * (so a later rename can be followed), finds saved places whose id has gone and moves their favorite, notes and
 * progress to the property they became, and reports the ones that could not be found.
 */
export async function reconcileSavedData(current: Property[]): Promise<ReconcileResult> {
  const [savedIds, known] = await Promise.all([listSavedIds(), listKnown()])
  const byId = new Map(current.map((p) => [p.id, p]))

  // Plan against what was known *before* this refresh, since the refresh only touches places still in the list.
  const plan = planRelinks(savedIds, known, current)
  await relinkIds(plan)

  const nowSaved = savedIds.map((id) => plan.get(id) ?? id)
  await putKnown(nowSaved.flatMap((id) => (byId.has(id) ? [knownFrom(byId.get(id) as Property)] : [])))

  const knownById = new Map<string, Known>(known.map((k) => [k.propertyId, k]))
  const orphans = nowSaved
    .filter((id) => !byId.has(id))
    .map((id) => ({ propertyId: id, name: knownById.get(id)?.name ?? '', address: knownById.get(id)?.address ?? '' }))
  return { relinked: plan.size, orphans }
}

// Who needs to know: the providers reload after places are moved; the Favorites page lists the ones not found.
let orphans: Orphan[] = []
const changed = new Set<() => void>()
const orphanListeners = new Set<() => void>()

export function setOrphans(next: Orphan[]) {
  orphans = next
  orphanListeners.forEach((l) => l())
}

export function notifySavedDataChanged() {
  changed.forEach((l) => l())
}

export function onSavedDataChanged(listener: () => void) {
  changed.add(listener)
  return () => {
    changed.delete(listener)
  }
}

export function useOrphans(): Orphan[] {
  return useSyncExternalStore(
    (l) => {
      orphanListeners.add(l)
      return () => {
        orphanListeners.delete(l)
      }
    },
    () => orphans,
  )
}
