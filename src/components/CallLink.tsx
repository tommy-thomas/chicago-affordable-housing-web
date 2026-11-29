import { describePhone, parsePhone } from '../data/phone'

/** A "Call" button for a property row. Renders nothing when the portal has no usable number. */
export function CallLink({ name, phone }: { name: string; phone: string }) {
  const parsed = parsePhone(phone)
  if (!parsed) return null
  const spoken = describePhone(parsed)
  return (
    <a href={`tel:${parsed.tel}`} className="call-link" aria-label={`Call ${name} at ${spoken}`} title={spoken}>
      Call
    </a>
  )
}
