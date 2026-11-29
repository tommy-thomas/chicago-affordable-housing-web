import { badgeTone } from '../data/propertyTypes'

/** The property type as a small label. The words carry the meaning; the color is only an extra cue. */
export function TypeBadge({ type }: { type: string }) {
  return <span className={`badge badge-${badgeTone(type)}`}>{type}</span>
}
