import { HowToApply } from '../components/HowToApply'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { TypeGlossary } from '../components/TypeGlossary'
import { ExternalLink } from '../components/ExternalLink'
import { feedbackUrl } from '../data/feedback'
import { TYPE_INFO } from '../data/propertyTypes'
import { useT } from '../i18n/useLanguage'

export function InfoPage() {
  const t = useT()
  useDocumentTitle(t.titles.info)
  return (
    <div className="page prose">
      <h1>Information</h1>
      <h2>Chicago Data Portal</h2>
      <p>
        This website is not affiliated with or endorsed by the City of Chicago or any government entity. It is an
        independent website that uses data from www.cityofchicago.org for informational purposes. Users should refer to
        official government sources for authoritative information regarding affordable housing in Chicago.
      </p>
      <p>
        The data displayed on this website is derived from the{' '}
        <a href="https://data.cityofchicago.org/Community-Economic-Development/Affordable-Rental-Housing-Developments/s6ha-ppgi/about_data">
          Chicago Data Portal
        </a>
        . It does not constitute a complete list of affordable housing in Chicago. For information on affordable rental
        properties in Chicago and Illinois, call (877) 428-8844 or visit{' '}
        <a href="http://www.ilhousingsearch.org/">ilhousingsearch.org</a>.
      </p>
      <h2>Property types explained</h2>
      <TypeGlossary types={Object.keys(TYPE_INFO)} defaultOpen />
      <HowToApply />
      <h2>Add it to your home screen</h2>
      <p>
        You can add this website to your phone's home screen or your computer so it opens like an app. On an iPhone, open it in
        Safari, tap Share, then Add to Home Screen. In Chrome or Edge, use the install icon in the address bar or the browser
        menu. After your first visit it keeps working with a poor connection. On an iPhone, the home-screen version keeps its
        own saved favorites and notes, separate from Safari, so use Export and Import on the Favorites page to move them.
      </p>
      <h2>Feedback</h2>
      <p>
        Found a mistake or have an idea?{' '}
        <ExternalLink href={feedbackUrl()}>Tell us on GitHub</ExternalLink>. What you write there is public, so please leave out
        personal details. This website is not run by the City of Chicago.
      </p>
      <p className="muted">Map data &copy; OpenStreetMap contributors.</p>
    </div>
  )
}
