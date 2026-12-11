import { useId } from 'react'
import { HELPLINE } from '../data/propertyTypes'
import { useT } from '../i18n/useLanguage'

export function HowToApply({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const t = useT()
  const Heading = `h${headingLevel}` as 'h2' | 'h3'
  const headingId = useId()
  return (
    <section className="how-to-apply" aria-labelledby={headingId}>
      <Heading id={headingId}>{t.eligibility.howToApply.heading}</Heading>
      <ol>
        {t.eligibility.howToApply.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p>
        {t.eligibility.howToApply.statewideBefore} <a href={HELPLINE.site}>{HELPLINE.siteName}</a> {t.eligibility.howToApply.statewideMiddle}{' '}
        <a href={`tel:${HELPLINE.tel}`}>{HELPLINE.phone}</a>.
      </p>
      <p className="muted">{t.eligibility.howToApply.note}</p>
    </section>
  )
}
