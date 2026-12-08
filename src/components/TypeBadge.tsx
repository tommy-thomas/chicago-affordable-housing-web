import { badgeTone } from '../data/propertyTypes'
import { typeName } from '../i18n/names'
import { useT } from '../i18n/useLanguage'

/** The property type as a small label. The words carry the meaning; the color is only an extra cue. */
export function TypeBadge({ type }: { type: string }) {
  const t = useT()
  return <span className={`badge badge-${badgeTone(type)}`}>{typeName(t, type)}</span>
}
