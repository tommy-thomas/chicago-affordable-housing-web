import { needsReviewNotice } from '../i18n/review'
import { useLanguage } from '../i18n/useLanguage'

/** A short notice under Spanish eligibility wording until a fluent person has reviewed it (REVIEWED in es.ts). */
export function ReviewNotice() {
  const { language, t } = useLanguage()
  if (!needsReviewNotice(language)) return null
  return <p className="review-notice">{t.eligibility.notice}</p>
}
