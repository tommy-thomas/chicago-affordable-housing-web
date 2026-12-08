import { memo } from 'react'
import { formatMiles } from '../data/geo'
import { setHovered, useIsHovered } from '../hooks/hoveredProperty'
import { useT } from '../i18n/useLanguage'
import type { Property } from '../types'
import { CallLink } from './CallLink'
import { FavoriteButton } from './FavoriteButton'
import type { Tracking } from '../data/tracking'
import { PropertyLink } from './PropertyLink'
import { StatusBadge } from './StatusBadge'
import { TypeBadge } from './TypeBadge'

interface Props {
  property: Property
  /** Miles from the user, when "Near me" is on. */
  miles?: number
  /** Whether this property's details are open. */
  selected: boolean
  /** The person's progress with this place, shown as a badge (on the Favorites page). */
  tracking?: Tracking
}

/**
 * One row of the list. It lights up when its pin on the map is pointed at, and the other way round. Memoized, so
 * pointing at one row does not redraw the other hundreds.
 */
export const PropertyRow = memo(function PropertyRow({ property: p, miles, selected, tracking }: Props) {
  const t = useT()
  const hovered = useIsHovered(p.id)
  const classes = ['property-item', hovered && 'is-hovered', selected && 'is-selected'].filter(Boolean).join(' ')
  return (
    <li
      className={classes}
      data-property-id={p.id}
      onMouseEnter={() => setHovered(p.id)}
      onMouseLeave={() => setHovered(null)}
      onFocus={() => setHovered(p.id)}
      onBlur={() => setHovered(null)}
    >
      <PropertyLink id={p.id} className="property-link">
        <strong>{p.name}</strong>
        <span>{p.address}</span>
        <span className="meta">
          {miles !== undefined && <strong className="distance">{formatMiles(miles)}</strong>}
          <TypeBadge type={p.propertyType} />
          <strong className="units">{t.count.units(p.units)}</strong>
          <span className="muted">{p.communityArea}</span>
          {tracking && <StatusBadge tracking={tracking} />}
        </span>
      </PropertyLink>
      <CallLink name={p.name} phone={p.phone} />
      <FavoriteButton id={p.id} name={p.name} />
    </li>
  )
})
