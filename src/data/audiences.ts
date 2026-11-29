/**
 * "Who is this housing for?" in everyday words, each standing for one or more of the City's property types. These
 * are descriptions of how the City labels a property, not eligibility rules, so the wording says "for" a group and
 * the page tells people to confirm with the property.
 */
export interface Audience {
  id: string
  label: string
  /** The property types (as categorized in api.ts) that belong to this group. */
  types: string[]
}

export const AUDIENCES: Audience[] = [
  { id: 'income', label: 'Anyone with a limited income', types: ['Multifamily', 'ARO'] },
  { id: 'seniors', label: 'Seniors', types: ['Senior'] },
  { id: 'supportive', label: 'Supportive services', types: ['Supportive'] },
  { id: 'veterans', label: 'Veterans', types: ['Veterans'] },
  { id: 'disabilities', label: 'People with disabilities or experiencing homelessness', types: ['Disabilities / Homeless'] },
  { id: 'artists', label: 'Artists', types: ['Artist Housing'] },
  { id: 'sro', label: 'Single-room (SRO)', types: ['SRO'] },
  { id: 'generations', label: 'Different generations', types: ['Inter-generational'] },
]

export const AUDIENCE_IDS = AUDIENCES.map((a) => a.id)

/** True when the property's type belongs to any of the chosen groups (or none are chosen). */
export function inAudiences(propertyType: string, chosen: string[]): boolean {
  if (chosen.length === 0) return true
  return AUDIENCES.some((a) => chosen.includes(a.id) && a.types.includes(propertyType))
}
