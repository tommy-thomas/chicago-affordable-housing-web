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
