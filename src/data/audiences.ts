/**
 * "Who is this housing for?" in everyday words, each standing for one or more of the City's property types. These
 * are descriptions of how the City labels a property, not eligibility rules, so the wording says "for" a group and
 * the page tells people to confirm with the property.
 */
export interface Audience {
  id: string
  /** The property types (as categorized in api.ts) that belong to this group. */
  types: string[]
}

export const AUDIENCES: Audience[] = [
  { id: 'income', types: ['Multifamily', 'ARO'] },
  { id: 'seniors', types: ['Senior'] },
  { id: 'supportive', types: ['Supportive'] },
  { id: 'veterans', types: ['Veterans'] },
  { id: 'disabilities', types: ['Disabilities / Homeless'] },
  { id: 'artists', types: ['Artist Housing'] },
  { id: 'sro', types: ['SRO'] },
  { id: 'generations', types: ['Inter-generational'] },
]

export const AUDIENCE_IDS = AUDIENCES.map((a) => a.id)

/** True when the property's type belongs to any of the chosen groups (or none are chosen). */
export function inAudiences(propertyType: string, chosen: string[]): boolean {
  if (chosen.length === 0) return true
  return AUDIENCES.some((a) => chosen.includes(a.id) && a.types.includes(propertyType))
}
