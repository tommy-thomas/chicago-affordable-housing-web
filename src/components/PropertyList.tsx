import { Link } from 'react-router-dom'
import type { Property } from '../types'
import { FavoriteButton } from './FavoriteButton'

export function PropertyList({ properties }: { properties: Property[] }) {
  if (properties.length === 0) return <p className="empty">No results</p>
  return (
    <ul className="property-list">
      {properties.map((p) => (
        <li key={p.id} className="property-item">
          <Link to={`/property/${p.id}`} className="property-link">
            <strong>{p.name}</strong>
            <span>{p.address}</span>
            <span className="muted">
              {p.propertyType} · {p.units} units · {p.communityArea}
            </span>
          </Link>
          <FavoriteButton id={p.id} name={p.name} />
        </li>
      ))}
    </ul>
  )
}
