import { HowToApply } from '../components/HowToApply'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { TypeGlossary } from '../components/TypeGlossary'
import { ExternalLink } from '../components/ExternalLink'
import { feedbackUrl } from '../data/feedback'
import { HELPLINE, TYPES_WITH_INFO } from '../data/propertyTypes'
import { useT } from '../i18n/useLanguage'

export function InfoPage() {
  const t = useT()
  useDocumentTitle(t.titles.info)
  return (
    <div className="page prose">
      <h1>{t.info.heading}</h1>
      <h2>{t.info.portalHeading}</h2>
      <p>{t.info.disclaimer}</p>
      <p>
        {t.info.dataBefore}{' '}
        <a href="https://data.cityofchicago.org/Community-Economic-Development/Affordable-Rental-Housing-Developments/s6ha-ppgi/about_data">
          {t.info.dataLink}
        </a>
        {t.info.dataAfter(HELPLINE.phone)} <a href="http://www.ilhousingsearch.org/">{HELPLINE.siteName}</a>.
      </p>
      <h2>{t.info.typesHeading}</h2>
      <TypeGlossary types={TYPES_WITH_INFO} defaultOpen />
      <HowToApply />
      <h2>{t.info.homeHeading}</h2>
      <p>{t.info.homeBody}</p>
      <h2>{t.info.feedbackHeading}</h2>
      <p>
        {t.info.feedbackBefore} <ExternalLink href={feedbackUrl()}>{t.info.feedbackLink}</ExternalLink>
        {t.info.feedbackAfter}
      </p>
      <p className="muted">{t.info.mapCredit}</p>
    </div>
  )
}
