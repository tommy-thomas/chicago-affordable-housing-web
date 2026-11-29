import { useEffect, useRef } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { ExplorePage } from './pages/ExplorePage'
import { FavoritesPage } from './pages/FavoritesPage'
import { InfoPage } from './pages/InfoPage'
import { PropertyPage } from './pages/PropertyPage'
import { useDocumentTitle } from './hooks/useDocumentTitle'

function NotFound() {
  useDocumentTitle('Page not found')
  return (
    <div className="page">
      <h1>Page not found</h1>
      <p>We could not find that page. Try the map or your favorites using the links at the top.</p>
    </div>
  )
}

export default function App() {
  const mainRef = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const firstRender = useRef(true)

  // In a single-page app the browser does not move focus when the screen changes, so a keyboard or screen reader
  // user would be left on a link that no longer exists. Move focus to the new screen's content instead.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    mainRef.current?.focus()
  }, [pathname])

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
        Skip to main content
      </a>
      <header className="app-header">
        <NavLink to="/" className="brand">
          Chicago Affordable Housing
        </NavLink>
        <nav aria-label="Main">
          <NavLink to="/" end>Explore</NavLink>
          <NavLink to="/favorites">Favorites</NavLink>
          <NavLink to="/info">Info</NavLink>
        </nav>
      </header>
      <main id="main" ref={mainRef} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<ExplorePage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/property/:id" element={<PropertyPage />} />
          <Route path="/info" element={<InfoPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  )
}
