/**
 * The person's own record of where they are with each place. These are their notes to themselves, not facts from the
 * City, so the wording is in their voice ("You were approved") and nothing here is checked or sent anywhere.
 */
export interface StatusOption {
  id: string
  label: string
}

export const STATUSES: StatusOption[] = [
  { id: 'interested', label: 'Interested' },
  { id: 'called', label: 'Called' },
  { id: 'applied', label: 'Applied' },
  { id: 'waitlist', label: 'On a waitlist' },
  { id: 'approved', label: 'You were approved' },
  { id: 'denied', label: 'You were denied' },
  { id: 'not-pursuing', label: 'Not pursuing' },
]

export const DEFAULT_STATUS = 'interested'

export function isStatusId(value: unknown): value is string {
  return typeof value === 'string' && STATUSES.some((s) => s.id === value)
}

export function statusLabel(id: string): string {
  return STATUSES.find((s) => s.id === id)?.label ?? STATUSES[0].label
}

/** One property's record. `date` is a calendar day, "2026-11-29", or empty. */
export interface Tracking {
  propertyId: string
  status: string
  date: string
  /** When the person last changed it (milliseconds), for "recently updated" ordering. */
  updatedAt: number
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** A calendar day from a date field, or null if it is not a real one. */
export function cleanDate(value: unknown): string | null {
  if (typeof value !== 'string') return null
  if (value === '') return ''
  if (!DAY.test(value)) return null
  const d = new Date(`${value}T00:00:00`)
  // JavaScript rolls Feb 31 over to March 3, so check that the day came back as it went in.
  return Number.isNaN(d.getTime()) || todayLocal(d) !== value ? null : value
}

/** "Nov 29, 2026" for a stored day; empty for none. Parsed as a local day so it never slips to the day before. */
export function formatDay(day: string): string {
  if (!day) return ''
  const d = new Date(`${day}T00:00:00`)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function todayLocal(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
