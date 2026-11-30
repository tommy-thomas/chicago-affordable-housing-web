import type { Property } from '../types'
import { normalizeText } from './filters'

/**
 * What the app remembers about a saved place, taken from the City's list the last time the place was in it. The id of
 * a property is a hash of its name and address, so if the City edits either, the old id vanishes. With these details
 * kept, the place can be found again under its new id.
 */
export interface Known {
  propertyId: string
  name: string
  address: string
  lat: number | null
  lng: number | null
}

export function knownFrom(p: Property): Known {
  return { propertyId: p.id, name: p.name, address: p.address, lat: p.lat, lng: p.lng }
}

/** About 30 metres, in degrees of latitude and longitude, at Chicago's latitude. */
const NEAR_DEGREES = 0.0003

function unique<T>(items: T[]): T | null {
  return items.length === 1 ? items[0] : null
}

/**
 * For saved places that are no longer in the City's list under their id, work out which current property they became.
 * Tries, in order: the same address, the same name, a location within about 30 metres. A match counts only if it is the
 * single candidate, and only if no other missing place wants the same property or the property already has its own
 * saved data, so nothing is ever guessed between two possibilities. Returns old id to new id.
 */
export function planRelinks(savedIds: string[], known: Known[], current: Property[]): Map<string, string> {
  const currentIds = new Set(current.map((p) => p.id))
  const saved = new Set(savedIds)
  const taken = new Set(savedIds.filter((id) => currentIds.has(id)))
  const free = current.filter((p) => !taken.has(p.id))
  const byOld = new Map(known.map((k) => [k.propertyId, k]))

  const wanted = new Map<string, string>()
  for (const oldId of saved) {
    if (currentIds.has(oldId)) continue
    const k = byOld.get(oldId)
    if (!k) continue
    const address = normalizeText(k.address)
    const name = normalizeText(k.name)
    const byAddress = address ? free.filter((p) => normalizeText(p.address) === address) : []
    const byName = name ? free.filter((p) => normalizeText(p.name) === name) : []
    const near =
      k.lat !== null && k.lng !== null
        ? free.filter(
            (p) => p.lat !== null && p.lng !== null && Math.abs(p.lat - (k.lat as number)) <= NEAR_DEGREES && Math.abs(p.lng - (k.lng as number)) <= NEAR_DEGREES,
          )
        : []
    const match = unique(byAddress) ?? unique(byName) ?? unique(near)
    if (match) wanted.set(oldId, match.id)
  }

  // Two missing places wanting the same property is a guess, so neither gets it.
  const counts = new Map<string, number>()
  for (const id of wanted.values()) counts.set(id, (counts.get(id) ?? 0) + 1)
  return new Map([...wanted].filter(([, id]) => counts.get(id) === 1))
}
