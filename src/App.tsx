import { NavLink, Route, Routes } from 'react-router-dom'
import { ExplorePage } from './pages/ExplorePage'
import { FavoritesPage } from './pages/FavoritesPage'
import { InfoPage } from './pages/InfoPage'
import { PropertyPage } from './pages/PropertyPage'

export default function App() {
  return (
    <>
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
      <Routes>
        <Route path="/" element={<ExplorePage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/property/:id" element={<PropertyPage />} />
        <Route path="/info" element={<InfoPage />} />
        <Route path="*" element={<main className="page"><p>Page not found.</p></main>} />
      </Routes>
    </>
  )
}
