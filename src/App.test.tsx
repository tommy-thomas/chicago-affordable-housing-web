import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fixture from './test/fixture.json'
import { axeViolations } from './test/axe'
import App from './App'
import { normalizeRows, type RawRow } from './data/api'
import type { Bounds } from './data/geo'
import type { Property } from './types'
import { FavoritesProvider } from './hooks/useFavorites'
import { NearMeProvider } from './hooks/NearMeProvider'

vi.mock('./data/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./data/api')>()),
  fetchProperties: vi.fn(),
}))
// The real map needs a browser layout engine; the map is checked in a real browser instead.
vi.mock('./components/PropertyMap', () => ({
  // Stands in for the map. The button pretends the person dragged the map to a box around the first property.
  PropertyMap: ({ label, properties, onUserMove }: { label?: string; properties: Property[]; onUserMove?: (b: Bounds) => void }) => (
    <div role="region" aria-label={label ?? 'Map of affordable housing properties'}>
      {onUserMove && properties[0] && (
        <button
          type="button"
          onClick={() =>
            onUserMove({
              south: (properties[0].lat as number) - 0.0005,
              west: (properties[0].lng as number) - 0.0005,
              north: (properties[0].lat as number) + 0.0005,
              east: (properties[0].lng as number) + 0.0005,
            })
          }
        >
          pan map
        </button>
      )}
    </div>
  ),
}))

import { fetchProperties } from './data/api'

const properties = normalizeRows(fixture as RawRow[])

function renderApp(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <FavoritesProvider>
        <NearMeProvider>
          <MemoryRouter initialEntries={[path]}>
            <App />
          </MemoryRouter>
        </NearMeProvider>
      </FavoritesProvider>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.mocked(fetchProperties).mockResolvedValue(properties)
  document.documentElement.lang = 'en'
  document.title = ''
})

const routes: [string, string, string][] = [
  ['Explore', '/', 'Find affordable housing'],
  ['Favorites', '/favorites', 'Favorites'],
  ['Information', '/info', 'Information'],
  ['Property', `/property/${properties[0].id}`, properties[0].name],
  ['Not found', '/nope', 'Page not found'],
]

describe('page structure and accessibility', () => {
  it.each(routes)('%s: one main landmark, one level-one heading, a specific title, and no axe violations', async (_n, path, title) => {
    renderApp(path)
    await waitFor(() => expect(document.title).toBe(`${title} | Chicago Affordable Housing`))
    if (path !== '/nope' && path !== '/info') await screen.findByRole('heading', { level: path === '/' ? 1 : 1 }, { timeout: 3000 })
    expect(document.querySelectorAll('main')).toHaveLength(1)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(await axeViolations(document, { region: true })).toEqual([])
  })

  it('every route has a different title', async () => {
    const titles = new Set<string>()
    for (const [, path] of routes) {
      const { unmount } = renderApp(path)
      await waitFor(() => expect(document.title).not.toBe(''))
      titles.add(document.title)
      unmount()
      document.title = ''
    }
    expect(titles.size).toBe(routes.length)
  })

  it('has a skip link as the first tab stop that moves focus to the main content', async () => {
    renderApp('/info')
    await userEvent.tab()
    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(document.getElementById('main')).toHaveFocus()
  })

  it('moves focus to the new page content when navigating', async () => {
    renderApp('/')
    await screen.findByRole('heading', { level: 1 })
    await userEvent.click(screen.getByRole('link', { name: 'Info' }))
    await waitFor(() => expect(document.getElementById('main')).toHaveFocus())
    expect(screen.getByRole('heading', { level: 1, name: 'Information' })).toBeInTheDocument()
  })

  it('offers a way to skip the map on the Explore page', async () => {
    renderApp('/')
    const link = await screen.findByRole('link', { name: 'Skip the map and go to the list' })
    await userEvent.click(link)
    expect(document.getElementById('results')).toHaveFocus()
  })
})


const listNames = () => Array.from(document.querySelectorAll('.property-link > strong')).map((e) => e.textContent as string)
const byName = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

describe('sorting the list', () => {
  it('lists properties A to Z by default', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    const names = listNames()
    expect(names).toHaveLength(properties.length)
    expect(names).toEqual([...names].sort(byName))
  })

  it('re-sorts when another sort is chosen', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'Most units')
    const unitsByName = new Map(properties.map((p) => [p.name, p.units]))
    const units = listNames().map((n) => unitsByName.get(n) as number)
    expect(units).toEqual([...units].sort((a, b) => b - a))
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'Fewest units')
    const asc = listNames().map((n) => unitsByName.get(n) as number)
    expect(asc).toEqual([...asc].sort((a, b) => a - b))
  })

  it('keeps the chosen sort in the address so it can be shared', async () => {
    renderApp('/?sort=units')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('units')
  })

  it('ignores an unknown sort in the address', async () => {
    renderApp('/?sort=bogus')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('name')
  })

  it('keeps the chosen sort when a filter changes', async () => {
    renderApp('/?sort=units')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    await userEvent.type(screen.getByRole('searchbox'), properties[0].name.slice(0, 4))
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('units')
  })
})

describe('Search this area', () => {
  it('does not offer it until the map has been moved, and does not change the list on its own', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    expect(screen.queryByRole('button', { name: 'Search this area' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'pan map' }))
    expect(screen.getByRole('button', { name: 'Search this area' })).toBeInTheDocument()
    expect(listNames()).toHaveLength(properties.length)
  })

  it('limits the list to the map area, then goes back to everything', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    await userEvent.click(screen.getByRole('button', { name: 'pan map' }))
    await userEvent.click(screen.getByRole('button', { name: 'Search this area' }))

    const inArea = listNames()
    expect(inArea.length).toBeGreaterThan(0)
    expect(inArea.length).toBeLessThan(properties.length)
    expect(inArea).toContain(properties[0].name)
    expect(screen.getByRole('heading', { name: `${inArea.length} in this map area` })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Search this area' })).not.toBeInTheDocument()

    await userEvent.click(within(screen.getByRole('heading', { name: /in this map area/ }).parentElement as HTMLElement).getByRole('button', { name: 'Show all' }))
    expect(listNames()).toHaveLength(properties.length)
    expect(screen.getByRole('heading', { name: `${properties.length} properties` })).toBeInTheDocument()
  })

  it('drops the area when a filter changes', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    await userEvent.click(screen.getByRole('button', { name: 'pan map' }))
    await userEvent.click(screen.getByRole('button', { name: 'Search this area' }))
    expect(screen.getByRole('heading', { name: /in this map area/ })).toBeInTheDocument()

    await userEvent.type(screen.getByRole('searchbox'), 'a')
    expect(screen.queryByRole('heading', { name: /in this map area/ })).not.toBeInTheDocument()
  })
})

describe('Near me with sorting', () => {
  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true })
  })

  it('defaults to nearest once the location is known, shows distances, and lets the person pick another sort', async () => {
    const first = properties[0]
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: { latitude: first.lat, longitude: first.lng } }) },
    })
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    expect(screen.queryByRole('option', { name: 'Nearest' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Near me' }))
    const sort = await screen.findByRole('combobox', { name: 'Sort by' })
    await waitFor(() => expect(sort).toHaveValue('nearest'))
    expect(listNames()[0]).toBe(first.name)
    expect(document.querySelector('.distance')).not.toBeNull()

    await userEvent.selectOptions(sort, 'Name (A–Z)')
    expect(listNames()).toEqual([...listNames()].sort(byName))
  })

  it('falls back to A to Z when the address asks for nearest but there is no location', async () => {
    renderApp('/?sort=nearest')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('name')
  })
})


describe('changing screens', () => {
  it('starts the new screen at the top of the page', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo')
    renderApp('/info')
    await screen.findByRole('heading', { level: 1, name: 'Information' })
    scrollTo.mockClear()
    await userEvent.click(screen.getByRole('link', { name: 'Favorites' }))
    await screen.findByRole('heading', { level: 1, name: 'Location Favorites' })
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
    scrollTo.mockRestore()
  })

  it('moves focus to the new content without letting that scroll the page', async () => {
    renderApp('/info')
    await screen.findByRole('heading', { level: 1, name: 'Information' })
    const main = document.getElementById('main') as HTMLElement
    const focus = vi.spyOn(main, 'focus')
    await userEvent.click(screen.getByRole('link', { name: 'Favorites' }))
    await waitFor(() => expect(focus).toHaveBeenCalledWith({ preventScroll: true }))
    focus.mockRestore()
  })
})
