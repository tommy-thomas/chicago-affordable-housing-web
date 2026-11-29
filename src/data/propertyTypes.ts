/**
 * Plain-language descriptions of the property categories shown in the app.
 * Eligibility varies by building and changes over time, so every description points people to the property.
 * Sources: City of Chicago Department of Housing (ARO and SRO pages), HUD Section 202 program description,
 * and general descriptions of supportive housing (Corporation for Supportive Housing, National Alliance to End Homelessness).
 * Do not add dollar income limits here: they change every year.
 */
export interface TypeInfo {
  summary: string
  whoFor: string
}

export const TYPE_INFO: Record<string, TypeInfo> = {
  Multifamily: {
    summary: 'Apartment buildings with rent-restricted units, usually built or renovated with City or federal affordable-housing funding.',
    whoFor: 'Usually open to households under an income limit that depends on household size. There is generally no special population requirement.',
  },
  ARO: {
    summary: "Apartments in newer buildings that set aside some units at lower rents under Chicago's Affordable Requirements Ordinance (ARO).",
    whoFor:
      "Households whose income is at or below the unit's limit. The City's general guideline is about 60% of Area Median Income, but limits vary by unit, from about 40% to 100%. You apply to each building, since there is no central City waitlist, and the property verifies your income with documents such as pay stubs and tax returns.",
  },
  Senior: {
    summary: 'Housing for older adults. Age minimums vary by building, often 55 or 62.',
    whoFor:
      'Older adults with limited income. Buildings listed as HUD 202 are federal Section 202 housing: at least one household member must be 62 or older and household income must be very low (50% of Area Median Income or below).',
  },
  Supportive: {
    summary:
      'Affordable housing paired with services such as case management and help with health care or jobs. Some buildings focus on a group, such as youth, families, or people living with HIV/AIDS.',
    whoFor: 'Often people who have experienced homelessness or who have a disability. Many buildings accept applicants by referral, so call first to ask how to apply.',
  },
  'Disabilities / Homeless': {
    summary: 'Housing for people with disabilities or people who are experiencing or have experienced homelessness, often with support services.',
    whoFor: 'Ask the property what documentation or referral is required before you apply.',
  },
  Veterans: {
    summary: 'Housing for military veterans, sometimes with supportive services.',
    whoFor: 'Veterans with limited income. The property may ask for proof of service.',
  },
  SRO: {
    summary:
      'Single-room occupancy: small rooms in a building where nearly all units are rooms. The City defines one as a single habitable room of up to 250 square feet, with or without a kitchen. Bathrooms and kitchens may be shared.',
    whoFor: 'Usually single adults who need a low-cost place to live. Ask whether the room is furnished and what is shared.',
  },
  'Artist Housing': {
    summary: 'Affordable apartments, sometimes live/work spaces, for working artists.',
    whoFor: 'Artists with limited income. The property may ask you to show that you are a practicing artist.',
  },
  'Inter-generational': {
    summary: 'Housing designed for people of different generations to live in the same community, such as older adults and families.',
    whoFor: 'Ask the property who it serves and what the age and income requirements are.',
  },
}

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

export const FALLBACK_INFO: TypeInfo = {
  summary: "This property's type is not described further in the City's data.",
  whoFor: 'Call the property to ask who it serves and what the requirements are.',
}

export function typeInfo(type: string): TypeInfo {
  return TYPE_INFO[type] ?? FALLBACK_INFO
}

export const HOW_TO_APPLY_STEPS = [
  'Call the property using the phone number on its page. Each building takes its own applications and keeps its own waitlist.',
  'Ask whether they are accepting applications, whether there is a waitlist, what the income limit is for your household size, and what documents you need.',
  'Have documents ready. Properties commonly ask for photo ID, recent pay stubs, tax returns, bank statements, and rental history.',
]

export const HELPLINE = { phone: '(877) 428-8844', tel: '+18774288844', site: 'https://www.ilhousingsearch.org/', siteName: 'ilhousingsearch.org' }
