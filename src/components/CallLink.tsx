import { describePhone, parsePhone } from '../data/phone'
import { useT } from '../i18n/useLanguage'

/** A "Call" button for a property row. Renders nothing when the portal has no usable number. */
export function CallLink({ name, phone }: { name: string; phone: string }) {
  const t = useT()
  const parsed = parsePhone(phone)
  if (!parsed) return null
  const spoken = describePhone(parsed, t.details.extension)
  return (
    <a href={`tel:${parsed.tel}`} className="call-link" aria-label={t.details.callTo(name, spoken)} title={spoken}>
      {t.details.call}
    </a>
  )
}
