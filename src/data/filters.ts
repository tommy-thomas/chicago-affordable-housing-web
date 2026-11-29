import type { Filters, Property } from '../types'
import { AUDIENCE_IDS, inAudiences } from './audiences'

// Street words are shortened the same way on both sides, so "South Michigan Avenue" finds "S. Michigan Ave."
const ABBREVIATIONS: Record<string, string> = {
  avenue: 'ave', street: 'st', boulevard: 'blvd', road: 'rd', drive: 'dr', court: 'ct', place: 'pl', parkway: 'pkwy',
  north: 'n', south: 's', east: 'e', west: 'w',
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,#'’]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ABBREVIATIONS[word] ?? word)
    .join(' ')
}

/** Every word typed must appear in the property's name, address, zip code, community area or manager. */
export function matchesQuery(p: Property, query: string): boolean {
  const words = normalizeText(query).split(' ').filter(Boolean)
  if (words.length === 0) return true
  const haystack = normalizeText([p.name, p.address, p.zip, p.communityArea, p.managementCompany].join(' '))
  return words.every((w) => haystack.includes(w))
}

export function applyFilters(properties: Property[], f: Filters): Property[] {
  return properties.filter(
    (p) =>
      inAudiences(p.propertyType, f.audiences) &&
      (f.types.length === 0 || f.types.includes(p.propertyType)) &&
      (f.communities.length === 0 || f.communities.includes(p.communityArea)) &&
      matchesQuery(p, f.query),
  )
}

export function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b))
}

export function parseFilters(params: URLSearchParams): Filters {
  return {
    // Only known groups count, so a stale or mistyped link cannot filter everything away.
    audiences: params.getAll('for').filter((id) => AUDIENCE_IDS.includes(id)),
    types: params.getAll('type'),
    communities: params.getAll('community'),
    query: params.get('q') ?? '',
  }
}

export function filtersToParams(f: Filters): URLSearchParams {
  const params = new URLSearchParams()
  f.audiences.forEach((a) => params.append('for', a))
  f.types.forEach((t) => params.append('type', t))
  f.communities.forEach((c) => params.append('community', c))
  if (f.query.trim()) params.set('q', f.query)
  return params
}
