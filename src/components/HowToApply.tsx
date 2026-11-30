import { useId } from 'react'
import { HELPLINE, HOW_TO_APPLY_STEPS } from '../data/propertyTypes'

export function HowToApply({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const Heading = `h${headingLevel}` as 'h2' | 'h3'
  const headingId = useId()
  return (
    <section className="how-to-apply" aria-labelledby={headingId}>
      <Heading id={headingId}>How to apply</Heading>
      <ol>
        {HOW_TO_APPLY_STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p>
        For statewide listings and help finding affordable housing, visit{' '}
        <a href={HELPLINE.site}>{HELPLINE.siteName}</a> or call <a href={`tel:${HELPLINE.tel}`}>{HELPLINE.phone}</a>.
      </p>
      <p className="muted">Availability and eligibility rules change. This website is not affiliated with the City of Chicago.</p>
    </section>
  )
}
