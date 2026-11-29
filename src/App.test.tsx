import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import fixture from './test/fixture.json'
import { axeViolations } from './test/axe'
import App from './App'
import { normalizeRows, type RawRow } from './data/api'
import { FavoritesProvider } from './hooks/useFavorites'

vi.mock('./data/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./data/api')>()),
  fetchProperties: vi.fn(),
}))
// The real map needs a browser layout engine; the map is checked in a real browser instead.
vi.mock('./components/PropertyMap', () => ({
  PropertyMap: ({ label }: { label?: string }) => <div role="region" aria-label={label ?? 'Map of affordable housing properties'} />,
}))

import { fetchProperties } from './data/api'

const properties = normalizeRows(fixture as RawRow[])

function renderApp(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <FavoritesProvider>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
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
