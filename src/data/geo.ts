import type { Property } from '../types'

export interface LatLng {
  lat: number
  lng: number
}

const EARTH_RADIUS_MILES = 3958.8

const toRadians = (deg: number) => (deg * Math.PI) / 180

/** Great-circle distance in miles (haversine). */
export function distanceMiles(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat)
  const dLng = toRadians(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(h)))
}

export interface Ranked {
  property: Property
  miles: number
}

/** Nearest first. Properties without coordinates go last. */
export function rankByDistance(properties: Property[], from: LatLng): Ranked[] {
  return properties
    .map((property) => ({
      property,
      miles:
        property.lat !== null && property.lng !== null
          ? distanceMiles(from, { lat: property.lat, lng: property.lng })
          : Number.POSITIVE_INFINITY,
    }))
    .sort((a, b) => a.miles - b.miles)
}

export function formatMiles(miles: number): string {
  if (!Number.isFinite(miles)) return ''
  if (miles < 0.1) return '<0.1 mi'
  if (miles < 10) return `${miles.toFixed(1)} mi`
  return `${Math.round(miles)} mi`
}

export interface Bounds {
  south: number
  west: number
  north: number
  east: number
}

/** Whether a property's location falls inside the box. Properties without coordinates are never inside. */
export function inBounds(p: Property, b: Bounds): boolean {
  return p.lat !== null && p.lng !== null && p.lat >= b.south && p.lat <= b.north && p.lng >= b.west && p.lng <= b.east
}

export function sameBounds(a: Bounds, b: Bounds, tolerance = 1e-6): boolean {
  return (
    Math.abs(a.south - b.south) < tolerance &&
    Math.abs(a.west - b.west) < tolerance &&
    Math.abs(a.north - b.north) < tolerance &&
    Math.abs(a.east - b.east) < tolerance
  )
}

/** A short stable string for a box, for use in keys. */
export function boundsKey(b: Bounds): string {
  return [b.south, b.west, b.north, b.east].map((n) => n.toFixed(4)).join(',')
}

const AREA_DECIMALS = 5

/** A box for the address bar: south,west,north,east, to about a metre. */
export function formatArea(b: Bounds): string {
  return [b.south, b.west, b.north, b.east].map((n) => n.toFixed(AREA_DECIMALS).replace(/\.?0+$/, '')).join(',')
}

/**
 * A box from the address bar, or null if it is missing or makes no sense (not four numbers, outside the globe, or
 * turned inside out), so a bad or edited link can never leave the person with a broken list.
 */
export function parseArea(value: string | null): Bounds | null {
  if (!value) return null
  const parts = value.split(',')
  if (parts.length !== 4 || parts.some((p) => p.trim() === '')) return null
  const [south, west, north, east] = parts.map(Number)
  if (![south, west, north, east].every(Number.isFinite)) return null
  if (south < -90 || north > 90 || west < -180 || east > 180 || south >= north || west >= east) return null
  return { south, west, north, east }
}

/** How close two boxes must be to count as the same one, after rounding for the address (about 10 metres). */
export const AREA_TOLERANCE = 1e-4
