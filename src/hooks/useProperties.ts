import { useQuery } from '@tanstack/react-query'
import { fetchProperties } from '../data/api'
import { readCache, writeCache } from '../data/db'
import type { Property } from '../types'

async function loadProperties(signal: AbortSignal): Promise<Property[]> {
  try {
    const fresh = await fetchProperties(signal)
    void writeCache(fresh).catch(() => {})
    return fresh
  } catch (err) {
    const cached = await readCache().catch(() => undefined)
    if (cached) return cached.properties
    throw err
  }
}

export function useProperties() {
  return useQuery({
    queryKey: ['properties'],
    queryFn: ({ signal }) => loadProperties(signal),
    staleTime: 1000 * 60 * 60,
  })
}
