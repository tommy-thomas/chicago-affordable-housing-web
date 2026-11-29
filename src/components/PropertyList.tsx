import type { Property } from '../types'
import { PropertyRow } from './PropertyRow'

interface Props {
  properties: Property[]
  /** Miles from the user, keyed by property id. Present only when "Near me" is on. */
  distances?: Map<string, number>
  /** The property whose details are open, if any. */
  selectedId?: string
}

export function PropertyList({ properties, distances, selectedId }: Props) {
  if (properties.length === 0) return <p className="empty">No results</p>
  return (
    <ul className="property-list">
      {properties.map((p) => (
        <PropertyRow key={p.id} property={p} miles={distances?.get(p.id)} selected={p.id === selectedId} />
      ))}
    </ul>
  )
}
