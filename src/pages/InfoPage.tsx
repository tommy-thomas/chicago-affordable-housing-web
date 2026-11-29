import { HowToApply } from '../components/HowToApply'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { TypeGlossary } from '../components/TypeGlossary'
import { ExternalLink } from '../components/ExternalLink'
import { feedbackUrl } from '../data/feedback'
import { TYPE_INFO } from '../data/propertyTypes'

export function InfoPage() {
  useDocumentTitle('Information')
  return (
    <div className="page prose">
      <h1>Information</h1>
      <h2>Chicago Data Portal</h2>
      <p>
        This application is not affiliated with or endorsed by the City of Chicago or any government entity. It is an
        independent tool that uses data from www.cityofchicago.org for informational purposes. Users should refer to
        official government sources for authoritative information regarding affordable housing in Chicago.
      </p>
      <p>
        The data displayed in this app is derived from the{' '}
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
      <h2>Feedback</h2>
      <p>
        Found a mistake or have an idea?{' '}
        <ExternalLink href={feedbackUrl()}>Tell us on GitHub</ExternalLink>. What you write there is public, so please leave out
        personal details. This site is not run by the City of Chicago.
      </p>
      <p className="muted">Map data &copy; OpenStreetMap contributors.</p>
    </div>
  )
}
