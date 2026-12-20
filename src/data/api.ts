import type { Property } from '../types'
import { saveDataDate } from './dataDate'

export const DATA_URL =
  'https://data.cityofchicago.org/resource/uahe-iimk.json?$limit=5000'

export interface RawRow {
  community_area?: string
  community_area_number?: string
  property_type?: string
  property_name?: string
  address?: string
  zip_code?: string
  phone_number?: string
  management_company?: string
  units?: string
  latitude?: string
  longitude?: string
}

function hash(input: string): string {
  let h = 5381
  for (let i = 0; i < input.length; i++) h = ((h << 5) + h + input.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

const TYPE_RULES: [RegExp, string][] = [
  [/^aro$/i, 'ARO'],
  [/artist/i, 'Artist Housing'],
  [/senior|65\+/i, 'Senior'],
  [/veteran/i, 'Veterans'],
  [/disab|homeless/i, 'Disabilities / Homeless'],
  [/sro/i, 'SRO'],
  [/supportive/i, 'Supportive'],
  [/inter-?generational/i, 'Inter-generational'],
  [/^mu/i, 'Multifamily'],
]

/** Every category categorizeType can produce, in rule order. */
export const CATEGORIES = TYPE_RULES.map(([, name]) => name)

/** Collapse the portal's inconsistent property_type values into a few categories. */
export function categorizeType(raw: string): string {
  const value = raw.trim()
  return TYPE_RULES.find(([re]) => re.test(value))?.[1] ?? (value || 'Other')
}

function toCoord(value: string | undefined): number | null {
  if (value == null || value.trim() === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

/** Convert raw Socrata rows into Property objects with stable, unique ids. */
export function normalizeRows(rows: RawRow[]): Property[] {
  const seen = new Map<string, number>()
  return rows.map((row) => {
    const name = (row.property_name ?? '').trim()
    const address = (row.address ?? '').trim()
    const base = hash(`${name}|${address}`.toLowerCase())
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    const lat = toCoord(row.latitude)
    const lng = toCoord(row.longitude)
    const units = Number(row.units)
    return {
      id: count === 0 ? base : `${base}-${count}`,
      name: name || 'Unnamed property',
      address,
      zip: (row.zip_code ?? '').trim(),
      phone: (row.phone_number ?? '').trim(),
      managementCompany: (row.management_company ?? '').trim(),
      units: Number.isFinite(units) ? units : 0,
      propertyType: categorizeType(row.property_type ?? ''),
      propertyTypeRaw: (row.property_type ?? '').trim(),
      communityArea: (row.community_area ?? '').trim(),
      communityAreaNumber: (row.community_area_number ?? '').trim(),
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
    }
  })
}

export async function fetchProperties(signal?: AbortSignal): Promise<Property[]> {
  const res = await fetch(DATA_URL, { signal })
  if (!res.ok) throw new Error(`Chicago Data Portal returned ${res.status}`)
  // The same response says when the City last changed this data; the footer shows it.
  saveDataDate(res.headers.get('Last-Modified'))
  return normalizeRows((await res.json()) as RawRow[])
}

/** A copy of the City's data that the website carries itself, refreshed every day (scripts/snapshot.mjs). */
export const SNAPSHOT_URL = './data/properties.json'

export interface Snapshot {
  /** When the City last changed its data, as an ISO date, if known. */
  updated: string | null
  rows: RawRow[]
}

/** The copy's contents, or null if it is not a copy (an error page, an empty list, something else). */
export function parseSnapshot(value: unknown): Snapshot | null {
  if (!value || typeof value !== 'object') return null
  const { rows, updated } = value as { rows?: unknown; updated?: unknown }
  if (!Array.isArray(rows) || rows.length === 0) return null
  if (!rows.every((row) => row && typeof row === 'object' && !Array.isArray(row))) return null
  return { rows: rows as RawRow[], updated: typeof updated === 'string' && Number.isFinite(Date.parse(updated)) ? updated : null }
}

/** The properties from the website's own copy of the City's data, for when the City's service does not answer. */
export async function fetchSnapshot(signal?: AbortSignal): Promise<Property[]> {
  const res = await fetch(SNAPSHOT_URL, { signal })
  if (!res.ok) throw new Error(`The saved copy answered ${res.status}`)
  const snapshot = parseSnapshot(await res.json())
  if (!snapshot) throw new Error('The saved copy is not usable')
  // The footer says when the City last changed its data, which is true of this copy too.
  saveDataDate(snapshot.updated ? new Date(snapshot.updated).toUTCString() : null)
  return normalizeRows(snapshot.rows)
}
