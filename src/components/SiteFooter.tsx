import { NavLink } from 'react-router-dom'
import { copyrightYears } from '../data/footer'
import { feedbackUrl } from '../data/feedback'
import { formatDataDate, useDataDate } from '../data/dataDate'
import { SITE_NAME } from '../data/site'
import { ExternalLink } from './ExternalLink'

// Worked out once, when the page loads, not on every render.
const YEARS = copyrightYears()

/**
 * The footer. The `data-page-footer` attribute lets the map and list on the Explore page find its height, so they can
 * fill exactly the rest of the window without pushing the footer off the screen.
 */
export function SiteFooter({ inert = false }: { inert?: boolean }) {
  const dataDate = useDataDate()
  return (
    <footer className="site-footer" data-page-footer inert={inert}>
      <p className="footer-copyright">
        &copy; {YEARS} {SITE_NAME}
      </p>
      <nav aria-label="Footer">
        <ul>
          <li>
            <ExternalLink href={feedbackUrl()} title="Opens a public GitHub page where you can write to us">
              Send feedback
            </ExternalLink>
          </li>
          <li>
            <NavLink to="/info">About this data</NavLink>
          </li>
        </ul>
      </nav>
      <p className="footer-note">
        Data from the City of Chicago Data Portal.{dataDate && ` City data last updated ${formatDataDate(dataDate)}.`} Not affiliated
        with the City of Chicago.
      </p>
    </footer>
  )
}
