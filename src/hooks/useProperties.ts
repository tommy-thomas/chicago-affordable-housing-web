import { useQuery } from '@tanstack/react-query'
import { fetchProperties, fetchSnapshot } from '../data/api'
import { readCache, writeCache } from '../data/db'
import { notifySavedDataChanged, reconcileSavedData, setOrphans } from '../data/savedData'
import type { Property } from '../types'

async function loadProperties(signal: AbortSignal): Promise<Property[]> {
  try {
    const fresh = await fetchProperties(signal)
    void writeCache(fresh).catch(() => {})
    // Follow saved places the City has renamed, and note any it has removed. Never allowed to break loading.
    void reconcileSavedData(fresh)
      .then((r) => {
        setOrphans(r.orphans)
        if (r.relinked > 0) notifySavedDataChanged()
      })
      .catch(() => {})
    return fresh
  } catch (err) {
    const cached = await readCache().catch(() => undefined)
    if (cached) return cached.properties
    // A first visit with the City's service down: use the copy the website carries itself. If that fails too, say why the City failed.
    try {
      return await fetchSnapshot(signal)
    } catch {
      throw err
    }
  }
}

export function useProperties() {
  return useQuery({
    queryKey: ['properties'],
    queryFn: ({ signal }) => loadProperties(signal),
    staleTime: 1000 * 60 * 60,
  })
}
