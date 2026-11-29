import type { Filters, Property } from '../types'

export function applyFilters(properties: Property[], f: Filters): Property[] {
  return properties.filter(
    (p) =>
      (f.types.length === 0 || f.types.includes(p.propertyType)) &&
      (f.communities.length === 0 || f.communities.includes(p.communityArea)),
  )
}

export function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b))
}

export function parseFilters(params: URLSearchParams): Filters {
  return {
    types: params.getAll('type'),
    communities: params.getAll('community'),
  }
}

export function filtersToParams(f: Filters): URLSearchParams {
  const params = new URLSearchParams()
  f.types.forEach((t) => params.append('type', t))
  f.communities.forEach((c) => params.append('community', c))
  return params
}
