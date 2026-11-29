import { parsePhone } from '../data/phone'

/** A phone number people can read and tap. Falls back to the raw text if it is not a normal number. */
export function PhoneLink({ phone }: { phone: string }) {
  const parsed = parsePhone(phone)
  if (!parsed) return <>{phone || '—'}</>
  return (
    <>
      <a href={`tel:${parsed.tel}`}>{parsed.display}</a>
      {parsed.extension && <span className="muted-inline">, ext. {parsed.extension}</span>}
    </>
  )
}
