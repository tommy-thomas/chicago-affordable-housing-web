import type { ReactNode } from 'react'
import type { Property } from '../types'
import type { Tracking } from '../data/tracking'
import { useT } from '../i18n/useLanguage'
import { PropertyRow } from './PropertyRow'

interface Props {
  properties: Property[]
  /** Miles from the user, keyed by property id. Present only when "Near me" is on. */
  distances?: Map<string, number>
  /** The property whose details are open, if any. */
  selectedId?: string
  /** The person's progress by property id; rows with a record show a badge. */
  tracking?: Map<string, Tracking>
  /** What to show when there are no rows. */
  empty?: ReactNode
}

export function PropertyList({ properties, distances, selectedId, tracking, empty }: Props) {
  const t = useT()
  if (properties.length === 0) return <>{empty ?? <p className="empty">{t.results.noResults}</p>}</>
  return (
    <ul className="property-list">
      {properties.map((p) => (
        <PropertyRow key={p.id} property={p} miles={distances?.get(p.id)} selected={p.id === selectedId} tracking={tracking?.get(p.id)} />
      ))}
    </ul>
  )
}
