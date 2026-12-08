import { useEffect, useRef } from 'react'
import { NavLink, Route, Routes, useLocation, useMatch, useNavigationType } from 'react-router-dom'
import { ExplorePage } from './pages/ExplorePage'
import { FavoritesPage } from './pages/FavoritesPage'
import { InfoPage } from './pages/InfoPage'
import { PHONE_WIDTH } from './data/layout'
import { SITE_NAME } from './data/site'
import { screenOf, shouldScrollToTop } from './data/navigation'
import { SiteFooter } from './components/SiteFooter'
import { Announcer } from './components/Announcer'
import { LanguageSwitch } from './components/LanguageSwitch'
import { useT } from './i18n/useLanguage'
import { useMediaQuery } from './hooks/useMediaQuery'
import { useDocumentTitle } from './hooks/useDocumentTitle'

function NotFound() {
  const t = useT()
  useDocumentTitle(t.notFound.title)
  return (
    <div className="page">
      <h1>{t.notFound.title}</h1>
      <p>{t.notFound.body}</p>
    </div>
  )
}

export default function App() {
  const t = useT()
  const mainRef = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  // Opening or closing a property's details is not a change of screen: the map and list stay put underneath.
  const screen = screenOf(pathname)
  const detailsOpen = useMatch('/property/:id') !== null
  const phone = useMediaQuery(PHONE_WIDTH)
  const behindPhoneSheet = detailsOpen && phone
  const firstRender = useRef(true)

  // In a single-page app the browser does not move focus when the screen changes, so a keyboard or screen reader
  // user would be left on a link that no longer exists. Move focus to the new screen's content instead.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    // Focusing must not scroll by itself: Back to the list restores its own position, and everything else starts at the top.
    mainRef.current?.focus({ preventScroll: true })
    if (shouldScrollToTop(navigationType, pathname)) window.scrollTo(0, 0)
    // Only a change of screen matters here, not the navigation type changing on its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen])

  return (
    <>
      {/* Hash routing means a real #fragment link would change the route, so focus the target in code. */}
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault()
          mainRef.current?.focus()
        }}
      >
        {t.site.skipToMain}
      </a>
      <header className="app-header" inert={behindPhoneSheet}>
        <NavLink to="/" className="brand">
          {SITE_NAME}
        </NavLink>
        <div className="header-links">
          <nav aria-label={t.site.primaryNav}>
            <NavLink to="/" end>{t.nav.explore}</NavLink>
            <NavLink to="/favorites">{t.nav.favorites}</NavLink>
            <NavLink to="/info">{t.nav.info}</NavLink>
          </nav>
          <LanguageSwitch />
        </div>
      </header>
      <main id="main" ref={mainRef} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<ExplorePage />}>
            {/* Details open over the map and list inside ExplorePage, so this child route renders nothing itself. */}
            <Route path="property/:id" element={null} />
          </Route>
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/info" element={<InfoPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <SiteFooter inert={behindPhoneSheet} />
      <Announcer />
    </>
  )
}
