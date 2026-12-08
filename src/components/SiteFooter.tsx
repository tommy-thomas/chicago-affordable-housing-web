import { NavLink } from 'react-router-dom'
import { copyrightYears } from '../data/footer'
import { feedbackUrl } from '../data/feedback'
import { formatDataDate, useDataDate } from '../data/dataDate'
import { SITE_NAME } from '../data/site'
import { useLanguage } from '../i18n/useLanguage'
import { ExternalLink } from './ExternalLink'

// Worked out once, when the page loads, not on every render.
const YEARS = copyrightYears()

/**
 * The footer. The `data-page-footer` attribute lets the map and list on the Explore page find its height, so they can
 * fill exactly the rest of the window without pushing the footer off the screen.
 */
export function SiteFooter({ inert = false }: { inert?: boolean }) {
  const dataDate = useDataDate()
  const { language, t } = useLanguage()
  return (
    <footer className="site-footer" data-page-footer inert={inert}>
      <p className="footer-copyright">
        &copy; {YEARS} {SITE_NAME}
      </p>
      <nav aria-label={t.site.footerNav}>
        <ul>
          <li>
            <ExternalLink href={feedbackUrl()} title={t.footer.feedbackTitle}>
              {t.footer.sendFeedback}
            </ExternalLink>
          </li>
          <li>
            <NavLink to="/info">{t.footer.aboutData}</NavLink>
          </li>
        </ul>
      </nav>
      <p className="footer-note">
        {t.footer.note(dataDate ? formatDataDate(dataDate, language) : null)}
      </p>
    </footer>
  )
}
