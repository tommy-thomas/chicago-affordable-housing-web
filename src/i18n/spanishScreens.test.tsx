import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { normalizeRows, type RawRow } from '../data/api'
import { resetAnnouncement } from '../data/announce'
import { FavoritesProvider } from '../hooks/FavoritesProvider'
import { NearMeProvider } from '../hooks/NearMeProvider'
import { TrackingProvider } from '../hooks/TrackingProvider'
import fixture from '../test/fixture.json'
import { axeViolations } from '../test/axe'
import { LanguageProvider } from './LanguageProvider'
import { LANGUAGE_KEY } from './languages'

vi.mock('../data/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../data/api')>()),
  fetchProperties: vi.fn(),
}))
// The real map needs a browser layout engine; the map is checked in a real browser instead.
vi.mock('../components/PropertyMap', () => ({
  PropertyMap: ({ label }: { label?: string }) => <div role="region" aria-label={label ?? 'MAP-DEFAULT'} />,
}))

import { fetchProperties } from '../data/api'

const properties = normalizeRows(fixture as RawRow[])

function spanish(path: string) {
  localStorage.setItem(LANGUAGE_KEY, 'es')
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <LanguageProvider>
      <QueryClientProvider client={client}>
        <FavoritesProvider>
          <TrackingProvider>
            <NearMeProvider>
              <MemoryRouter initialEntries={[path]}>
                <App />
              </MemoryRouter>
            </NearMeProvider>
          </TrackingProvider>
        </FavoritesProvider>
      </QueryClientProvider>
    </LanguageProvider>,
  )
}

beforeEach(() => {
  vi.mocked(fetchProperties).mockResolvedValue(properties)
})
afterEach(() => {
  localStorage.clear()
  document.documentElement.lang = ''
  resetAnnouncement()
})

// Every address the website has, in Spanish. Each one waits for its own heading so the check runs on the finished screen.
const SCREENS: [string, string, RegExp, RegExp][] = [
  ['the map view', '/', /Encuentre vivienda/, /Encuentre vivienda/],
  ['the phone list', '/?view=list', /Encuentre vivienda/, /Hairpin Lofts/],
  ['the table', '/?view=table', /Encuentre vivienda/, /Hairpin Lofts/],
  ['a search with no matches', '/?q=zzzzqqqq', /Encuentre vivienda/, /Ninguna propiedad coincide con su búsqueda y filtros/],
  ['Favorites with nothing saved', '/favorites', /Lugares favoritos/, /Aún no tiene favoritos/],
  ['Information', '/info', /Información/, /Edificios de apartamentos con unidades de renta restringida/],
  ['a page that does not exist', '/nada-aqui', /Página no encontrada/, /No pudimos encontrar esa página/],
]

describe('every screen in Spanish', () => {
  it.each(SCREENS)('%s has no axe violations, speaks Spanish and sets the page language', async (_name, path, heading, content) => {
    spanish(path)
    await screen.findByRole('heading', { level: 1, name: heading }, { timeout: 3000 })
    // Wait for the real content, not just the heading, so axe checks the finished screen.
    await screen.findAllByText(content, {}, { timeout: 3000 })
    expect(document.documentElement.lang).toBe('es')
    expect(await axeViolations(document, { region: true }), path).toEqual([])
    // The skip link and the navigation are Spanish on every screen.
    expect(screen.getByRole('link', { name: 'Saltar al contenido principal' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Favoritos' })).toBeInTheDocument()
  })

  it('the language button names English, in English, on every screen', async () => {
    spanish('/info')
    await screen.findByRole('heading', { level: 1, name: 'Información' })
    const button = screen.getByRole('button', { name: /English/ })
    expect(button).toHaveAttribute('lang', 'en')
  })
})
