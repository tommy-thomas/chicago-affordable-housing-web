import { FIRST_YEAR } from './site'

/** "2026" in the first year, then "2026–2027", and so on. */
export function copyrightYears(now: Date = new Date(), first: number = FIRST_YEAR): string {
  const current = now.getFullYear()
  return current > first ? `${first}–${current}` : String(first)
}
