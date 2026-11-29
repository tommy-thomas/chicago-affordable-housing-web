import { pluralize } from '../data/format'
import { formatMiles } from '../data/geo'
import type { Property } from '../types'
import { CallLink } from './CallLink'
import { FavoriteButton } from './FavoriteButton'
import { PropertyLink } from './PropertyLink'
import { TypeBadge } from './TypeBadge'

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
        <li key={p.id} className="property-item" data-property-id={p.id}>
          <PropertyLink id={p.id} className="property-link">
            <strong>{p.name}</strong>
            <span>{p.address}</span>
            <span className="meta">
              {distances?.has(p.id) && <strong className="distance">{formatMiles(distances.get(p.id) as number)}</strong>}
              <TypeBadge type={p.propertyType} />
              <strong className="units">{pluralize(p.units, 'unit')}</strong>
              <span className="muted">{p.communityArea}</span>
            </span>
          </PropertyLink>
          <CallLink name={p.name} phone={p.phone} />
          <FavoriteButton id={p.id} name={p.name} />
        </li>
      ))}
    </ul>
  )
}
