import { Link } from 'react-router-dom'
import { pluralize } from '../data/format'
import { formatMiles } from '../data/geo'
import type { Property } from '../types'
import { FavoriteButton } from './FavoriteButton'

interface Props {
  properties: Property[]
  /** Miles from the user, keyed by property id. Present only when "Near me" is on. */
  distances?: Map<string, number>
}

export function PropertyList({ properties, distances }: Props) {
  if (properties.length === 0) return <p className="empty">No results</p>
  return (
    <ul className="property-list">
      {properties.map((p) => (
        <li key={p.id} className="property-item">
          <Link to={`/property/${p.id}`} className="property-link">
            <strong>{p.name}</strong>
            <span>{p.address}</span>
            <span className="muted">
              {distances?.has(p.id) && <strong className="distance">{formatMiles(distances.get(p.id) as number)} · </strong>}
              {p.propertyType} · {pluralize(p.units, 'unit')} · {p.communityArea}
            </span>
          </Link>
          <FavoriteButton id={p.id} name={p.name} />
        </li>
      ))}
    </ul>
  )
}
