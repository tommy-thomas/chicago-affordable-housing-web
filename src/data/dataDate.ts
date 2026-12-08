import { useSyncExternalStore } from 'react'
import { localeOf, type Language } from '../i18n/languages'

const KEY = 'chicago-affordable-housing:data-date'

/** An HTTP date header ("Mon, 02 Jun 2025 23:08:38 GMT") as an ISO string, or null if it is missing or not a date. */
export function parseHttpDate(header: string | null): string | null {
  if (!header) return null
  const t = Date.parse(header)
  return Number.isFinite(t) ? new Date(t).toISOString() : null
}

/** "June 2, 2025", as the date was in Chicago, wherever the person is reading it. */
export function formatDataDate(iso: string, language: Language = 'en'): string {
  return new Date(iso).toLocaleDateString(localeOf(language), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Chicago' })
}

function read(): string | null {
  try {
    const value = localStorage.getItem(KEY)
    return value && Number.isFinite(Date.parse(value)) ? value : null
  } catch {
    return null
  }
}

// The date lives in memory for the page and in the browser's storage between visits, so it shows even offline.
let current: string | null = read()
const listeners = new Set<() => void>()

/** Remember the date the City's data file last changed (from the response that delivered it). */
export function saveDataDate(header: string | null) {
  const iso = parseHttpDate(header)
  if (!iso || iso === current) return
  current = iso
  try {
    localStorage.setItem(KEY, iso)
  } catch {
    // Storage may be full or blocked; the date still shows for this visit.
  }
  listeners.forEach((l) => l())
}

/** For tests: forget the date. */
export function resetDataDate() {
  current = null
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** When the City's data last changed, as an ISO string, or null if not known yet. Re-renders when it arrives. */
export function useDataDate(): string | null {
  return useSyncExternalStore(subscribe, () => current)
}
