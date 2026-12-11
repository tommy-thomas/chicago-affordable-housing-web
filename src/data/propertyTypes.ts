/**
 * Plain-language descriptions of the property categories shown on the website. The words are in src/i18n (English and Spanish).
 * Eligibility varies by building and changes over time, so every description points people to the property.
 * Sources: City of Chicago Department of Housing (ARO and SRO pages), HUD Section 202 program description,
 * and general descriptions of supportive housing (Corporation for Supportive Housing, National Alliance to End Homelessness).
 * Do not add dollar income limits to the explanations: they change every year.
 */
import { en, type Messages } from '../i18n/en'

export interface TypeInfo {
  summary: string
  whoFor: string
}

/** The property types that have an explanation. The words themselves live in the messages (en.ts and es.ts). */
export const TYPES_WITH_INFO = Object.keys(en.eligibility.types)

/** Which badge color a category gets. General-purpose types share a quiet gray so the special-population types stand out. */
export type BadgeTone = 'general' | 'senior' | 'supportive' | 'veterans' | 'disability' | 'artist' | 'sro' | 'intergen'

export const BADGE_TONE: Record<string, BadgeTone> = {
  Multifamily: 'general',
  ARO: 'general',
  Senior: 'senior',
  Supportive: 'supportive',
  'Disabilities / Homeless': 'disability',
  Veterans: 'veterans',
  SRO: 'sro',
  'Artist Housing': 'artist',
  'Inter-generational': 'intergen',
}

export function badgeTone(type: string): BadgeTone {
  return BADGE_TONE[type] ?? 'general'
}

/** What to say about a type, in the chosen language. A type with no explanation gets the fallback. */
export function typeInfo(t: Messages, type: string): TypeInfo {
  const known: Record<string, TypeInfo> = t.eligibility.types
  return Object.hasOwn(known, type) ? known[type] : t.eligibility.fallback
}

export const HELPLINE = { phone: '(877) 428-8844', tel: '+18774288844', site: 'https://www.ilhousingsearch.org/', siteName: 'ilhousingsearch.org' }
