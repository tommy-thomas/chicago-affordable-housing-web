import type { Language } from './languages'
import { REVIEWED } from './es'

/** True when this screen should say the Spanish eligibility wording has not been reviewed by a person yet. */
export function needsReviewNotice(language: Language): boolean {
  return language === 'es' && !REVIEWED
}
