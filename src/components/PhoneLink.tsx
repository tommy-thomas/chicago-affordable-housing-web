import { parsePhone } from '../data/phone'
import { useT } from '../i18n/useLanguage'

/** A phone number people can read and tap. Falls back to the raw text if it is not a normal number. */
export function PhoneLink({ phone }: { phone: string }) {
  const t = useT()
  const parsed = parsePhone(phone)
  if (!parsed) return <>{phone || '—'}</>
  return (
    <>
      <a href={`tel:${parsed.tel}`}>{parsed.display}</a>
      {parsed.extension && <span className="muted-inline">, {t.details.ext} {parsed.extension}</span>}
    </>
  )
}
