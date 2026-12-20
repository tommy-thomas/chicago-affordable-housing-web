import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fixture from './test/fixture.json'
import { axeViolations } from './test/axe'
import App from './App'
import { normalizeRows, type RawRow } from './data/api'
import type { Bounds } from './data/geo'
import type { Property } from './types'
import { FavoritesProvider } from './hooks/FavoritesProvider'
import { setFavorite } from './data/db'
import { NearMeProvider } from './hooks/NearMeProvider'
import { TrackingProvider } from './hooks/TrackingProvider'

vi.mock('./data/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./data/api')>()),
  fetchProperties: vi.fn(),
}))
// The real map needs a browser layout engine; the map is checked in a real browser instead.
vi.mock('./components/PropertyMap', () => ({
  // Stands in for the map. The button pretends the person dragged the map to a box around the first property.
  PropertyMap: ({ label, properties, onUserMove, focus }: { label?: string; properties: Property[]; onUserMove?: (b: Bounds) => void; focus?: { id: string } | null }) => (
    <div role="region" aria-label={label ?? 'Map of affordable housing properties'} data-focus={focus?.id}>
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

/** Shows the current address, so tests can check where the app is. */
function Where() {
  const { pathname, search } = useLocation()
  return <output data-testid="where">{pathname + search}</output>
}

function renderApp(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <FavoritesProvider>
        <TrackingProvider>
          <NearMeProvider>
            <MemoryRouter initialEntries={[path]}>
              <App />
              <Where />
            </MemoryRouter>
          </NearMeProvider>
        </TrackingProvider>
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
    await waitFor(() => expect(document.title).toBe(`${title} | Chicago Housing Finder`))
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


describe("a property's details panel", () => {
  const target = properties[0]
  const where = () => screen.getByTestId('where').textContent
  const rowLink = (name = target.name) =>
    Array.from(document.querySelectorAll<HTMLAnchorElement>('.property-link')).find((a) => a.textContent?.startsWith(name)) as HTMLAnchorElement
  const panel = () => screen.queryByRole('region', { name: target.name })
  const loaded = () => screen.findByRole('heading', { name: new RegExp(`^${properties.length} propert`) })

  async function openFromList(path = '/') {
    renderApp(path)
    await loaded()
    await userEvent.click(rowLink())
  }

  it('opens over the map and list instead of replacing the screen', async () => {
    await openFromList()
    expect(where()).toBe(`/property/${target.id}`)
    expect(panel()).toBeInTheDocument()
    expect(within(panel() as HTMLElement).getByText(new RegExp(target.address.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeInTheDocument()
    // The list and map are still there underneath, with every row.
    expect(document.querySelectorAll('.property-item')).toHaveLength(properties.length)
    expect(screen.getByRole('region', { name: 'Map of affordable housing properties' })).toBeInTheDocument()
    expect(document.title).toBe(`${target.name} | Chicago Housing Finder`)
  })

  it('keeps the same list on screen, and the same page, rather than loading a new one', async () => {
    renderApp('/')
    await loaded()
    const list = document.querySelector('.pane-list')
    await userEvent.click(rowLink())
    expect(document.querySelector('.pane-list')).toBe(list)
  })

  it('puts the list out of reach while the panel covers it', async () => {
    await openFromList()
    expect(document.querySelector('.pane-list')).toHaveAttribute('inert')
    // On a computer the map beside it stays usable.
    expect(document.querySelector('.pane-map')).not.toHaveAttribute('inert')
    expect(document.getElementById('main')?.previousElementSibling).not.toHaveAttribute('inert')
  })

  it('moves focus into the panel when it opens', async () => {
    await openFromList()
    expect(screen.getByRole('heading', { level: 2, name: target.name })).toHaveFocus()
  })

  it('closes from the Close button and gives the list back its place and focus', async () => {
    renderApp('/')
    await loaded()
    const link = rowLink()
    await userEvent.click(link)
    await userEvent.click(within(panel() as HTMLElement).getByRole('button', { name: /Close/ }))
    expect(panel()).not.toBeInTheDocument()
    expect(where()).toBe('/')
    expect(document.querySelector('.pane-list')).not.toHaveAttribute('inert')
    expect(rowLink()).toHaveFocus()
    expect(document.title).toBe('Find affordable housing | Chicago Housing Finder')
  })

  it('closes with Escape', async () => {
    await openFromList()
    await userEvent.keyboard('{Escape}')
    expect(panel()).not.toBeInTheDocument()
    expect(where()).toBe('/')
  })

  it('does not close when Escape is pressed somewhere else on the page', async () => {
    await openFromList()
    // The search box sits in the list, which the panel covers; the Community box stays reachable beside it.
    screen.getByRole('combobox', { name: 'Community' }).focus()
    await userEvent.keyboard('{Escape}')
    expect(panel()).toBeInTheDocument()
  })

  it('keeps the search, filters and sort in the address while open and after closing', async () => {
    renderApp(`/?q=${encodeURIComponent(target.name.slice(0, 5))}&sort=units`)
    await screen.findByRole('heading', { name: /propert/ })
    await userEvent.click(rowLink())
    expect(where()).toBe(`/property/${target.id}?q=${encodeURIComponent(target.name.slice(0, 5))}&sort=units`)
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('units')
    await userEvent.keyboard('{Escape}')
    expect(where()).toBe(`/?q=${encodeURIComponent(target.name.slice(0, 5))}&sort=units`)
  })

  it('opens straight from a shared link, over the map and list', async () => {
    renderApp(`/property/${target.id}`)
    await loaded()
    expect(panel()).toBeInTheDocument()
    expect(document.querySelectorAll('.property-item')).toHaveLength(properties.length)
    expect(document.title).toBe(`${target.name} | Chicago Housing Finder`)
  })

  it('tells the map which property is open, and clears it on close', async () => {
    renderApp(`/property/${target.id}`)
    await loaded()
    const map = () => screen.getByRole('region', { name: 'Map of affordable housing properties' })
    expect(map()).toHaveAttribute('data-focus', target.id)
    await userEvent.click(within(panel() as HTMLElement).getByRole('button', { name: /Close/ }))
    expect(map()).not.toHaveAttribute('data-focus')
  })

  it('steps to the next and previous property in the list as shown, and the map follows', async () => {
    renderApp(`/property/${target.id}`)
    await loaded()
    const names = Array.from(document.querySelectorAll('.property-item')).map((li) => li.getAttribute('data-property-id'))
    const i = names.indexOf(target.id)
    const map = () => screen.getByRole('region', { name: 'Map of affordable housing properties' })
    await userEvent.click(within(panel() as HTMLElement).getByRole('link', { name: /^Next/ }))
    expect(where()).toBe(`/property/${names[i + 1]}`)
    expect(map()).toHaveAttribute('data-focus', names[i + 1] as string)
    const second = properties.find((x) => x.id === names[i + 1]) as Property
    await userEvent.click(within(screen.getByRole('region', { name: second.name })).getByRole('link', { name: /^Previous/ }))
    expect(where()).toBe(`/property/${target.id}`)
    expect(map()).toHaveAttribute('data-focus', target.id)
  })

  it('closes a shared link to the list rather than leaving the site', async () => {
    renderApp(`/property/${target.id}`)
    await loaded()
    await userEvent.click(within(panel() as HTMLElement).getByRole('button', { name: /Close/ }))
    expect(where()).toBe('/')
  })

  it('says so for a link to a property that is not in the list', async () => {
    renderApp('/property/does-not-exist')
    await loaded()
    expect(screen.getByRole('region', { name: 'Property not found' })).toBeInTheDocument()
    expect(document.title).toBe('Property not found | Chicago Housing Finder')
    await userEvent.keyboard('{Escape}')
    expect(where()).toBe('/')
  })

  it('returns to Favorites, not the list, when opened from there', async () => {
    await setFavorite(target.id, true)
    renderApp('/favorites')
    await screen.findByRole('heading', { level: 1, name: 'Location Favorites' })
    const link = await waitFor(() => {
      const found = rowLink()
      expect(found).toBeTruthy()
      return found
    })
    await userEvent.click(link)
    await screen.findByRole('region', { name: target.name })
    await userEvent.click(within(panel() as HTMLElement).getByRole('button', { name: /Close/ }))
    expect(where()).toBe('/favorites')
    expect(await screen.findByRole('heading', { level: 1, name: 'Location Favorites' })).toBeInTheDocument()
    await setFavorite(target.id, false)
  })

  it('does not scroll the page or move focus away from the panel when it opens', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo')
    renderApp('/')
    await loaded()
    scrollTo.mockClear()
    await userEvent.click(rowLink())
    expect(scrollTo).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { level: 2, name: target.name })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(scrollTo).not.toHaveBeenCalled()
    scrollTo.mockRestore()
  })
})

describe("a property's details sheet on a phone", () => {
  const target = properties[0]
  const original = window.matchMedia
  beforeEach(() => {
    window.matchMedia = vi.fn(
      () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
    ) as typeof window.matchMedia
  })
  afterEach(() => {
    window.matchMedia = original
  })

  async function open() {
    renderApp('/')
    await screen.findByRole('heading', { name: /propert/ })
    await userEvent.click(
      Array.from(document.querySelectorAll<HTMLAnchorElement>('.property-link')).find((a) => a.textContent?.startsWith(target.name)) as HTMLAnchorElement,
    )
  }

  it('is a modal dialog', async () => {
    await open()
    const dialog = await screen.findByRole('dialog', { name: target.name })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
  })

  it('puts everything behind it out of reach, including the header', async () => {
    await open()
    await screen.findByRole('dialog', { name: target.name })
    expect(document.querySelector('header.app-header')).toHaveAttribute('inert')
    expect(document.querySelector('.view-toggle')).toHaveAttribute('inert')
    expect(document.querySelector('.pane-map')).toHaveAttribute('inert')
    expect(document.querySelector('.pane-list')).toHaveAttribute('inert')
    expect(screen.getByRole('searchbox').closest('[inert]')).not.toBeNull()
  })

  it('gives everything back when it closes', async () => {
    await open()
    await screen.findByRole('dialog', { name: target.name })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(document.querySelector('header.app-header')).not.toHaveAttribute('inert')
    expect(document.querySelector('.view-toggle')).not.toHaveAttribute('inert')
    expect(document.querySelector('.pane-list')).not.toHaveAttribute('inert')
    expect(screen.getByRole('searchbox').closest('[inert]')).toBeNull()
  })
})


describe('where the search and Reset live', () => {
  const total = properties.length
  /** The text of every "N of M properties" status on the page (the visible and the spoken words together). */
  const counts = () => screen.getAllByRole('status').map((e) => e.textContent ?? '').filter((t) => /of \d+ properties/.test(t))
  const loaded = () => screen.findByRole('heading', { name: new RegExp(`^${total} propert`) })

  describe('on a larger screen', () => {
    it('puts the search, Near me and Reset in the list header, under the Sort by menu', async () => {
      renderApp('/')
      await loaded()
      const head = document.querySelector('.list-head') as HTMLElement
      expect(within(head).getByRole('searchbox')).toBeInTheDocument()
      expect(within(head).getByRole('button', { name: 'Near me' })).toBeInTheDocument()
      expect(within(head).getByRole('button', { name: 'Reset' })).toBeInTheDocument()
      expect(within(head).getByRole('status', { name: '' }).textContent).toBe(`${total} of ${total} properties`)
    })

    it('puts them after the title and Sort by menu, in that order, so the tab order matches what you see', async () => {
      renderApp('/')
      await loaded()
      const head = document.querySelector('.list-head') as HTMLElement
      const order = Array.from(head.querySelectorAll('h2, select, input, button')).map((e) => e.tagName + ':' + (e.textContent || e.getAttribute('type') || ''))
      expect(order[0]).toMatch(/^H2:/)
      expect(order[1]).toMatch(/^SELECT:/)
      expect(order[2]).toBe('INPUT:search')
      expect(order[3]).toBe('BUTTON:Near me')
      expect(order[4]).toBe('BUTTON:Reset')
    })

    it('has no second search box or count at the top of the page', async () => {
      renderApp('/')
      await loaded()
      expect(screen.getAllByRole('searchbox')).toHaveLength(1)
      expect(document.querySelector('.filters-bar')).toBeNull()
      expect(counts()).toEqual([`${total} of ${total} properties`])
      expect(screen.queryByRole('button', { name: /^Filters/ })).not.toBeInTheDocument()
    })

    it('keeps Community and the property-type chips at the top', async () => {
      renderApp('/')
      await loaded()
      const filters = screen.getByRole('region', { name: 'Filters' })
      expect(within(filters).getByRole('combobox', { name: 'Community' })).toBeInTheDocument()
      expect(within(filters).getByRole('group', { name: 'Filter by property type' })).toBeInTheDocument()
    })

    it('searches, then Reset clears the search and the filters', async () => {
      renderApp('/')
      await loaded()
      const box = screen.getByRole('searchbox')
      await userEvent.type(box, properties[0].name.slice(0, 6))
      expect(listNames().length).toBeLessThan(total)
      const reset = within(document.querySelector('.list-head') as HTMLElement).getByRole('button', { name: 'Reset' })
      expect(reset).toBeEnabled()
      await userEvent.click(reset)
      expect(box).toHaveValue('')
      expect(listNames()).toHaveLength(total)
      expect(reset).toBeDisabled()
    })

    it('keeps Reset out of use when there is nothing to reset', async () => {
      renderApp('/')
      await loaded()
      expect(within(document.querySelector('.list-head') as HTMLElement).getByRole('button', { name: 'Reset' })).toBeDisabled()
    })

    it('sizes the map and list to the rest of the window by measuring what is above them', async () => {
      renderApp('/')
      await loaded()
      const explore = document.querySelector('.explore') as HTMLElement
      expect(explore.style.getPropertyValue('--above-panes')).toMatch(/^\d+px$/)
    })
  })

  describe('on a phone', () => {
    const original = window.matchMedia
    beforeEach(() => {
      window.matchMedia = vi.fn(
        () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
      ) as typeof window.matchMedia
    })
    afterEach(() => {
      window.matchMedia = original
    })

    it('keeps the search at the top, outside the list header, because the list is hidden on the Map view', async () => {
      renderApp('/')
      await loaded()
      expect(screen.getAllByRole('searchbox')).toHaveLength(1)
      expect(screen.getByRole('searchbox').closest('.list-head')).toBeNull()
      expect(document.querySelector('.list-head-extra')).toBeNull()
    })

    it('keeps the Filters button, the count and Reset together in the filter bar', async () => {
      renderApp('/')
      await loaded()
      const bar = document.querySelector('.filters-bar') as HTMLElement
      expect(within(bar).getByRole('button', { name: /^Filters/ })).toBeInTheDocument()
      expect(within(bar).getByRole('status').textContent).toBe(`${total} of ${total} properties`)
      expect(within(bar).getByRole('button', { name: 'Reset' })).toBeInTheDocument()
      expect(counts()).toHaveLength(1)
    })

    it('does not measure the space above the panes, which phones size on their own', async () => {
      renderApp('/')
      await loaded()
      expect((document.querySelector('.explore') as HTMLElement).style.getPropertyValue('--above-panes')).toBe('')
    })
  })
})

describe('Back to top', () => {
  const original = window.matchMedia
  const phone = (on: boolean) => {
    window.matchMedia = vi.fn(
      () => ({ matches: on, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
    ) as typeof window.matchMedia
  }
  const scrollFar = () => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 5000 })
    act(() => {
      fireEvent.scroll(window)
    })
  }
  afterEach(() => {
    window.matchMedia = original
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
  })
  const button = () => screen.queryByRole('button', { name: /back to top/i })

  it('appears on a phone in the list view after scrolling far, and moves focus to the top when used', async () => {
    phone(true)
    renderApp('/?view=list')
    await screen.findByRole('heading', { name: /propert/ })
    expect(button()).toBeNull()
    scrollFar()
    await userEvent.click(button() as HTMLElement)
    expect(document.getElementById('main')).toHaveFocus()
  })

  it('does not appear on the map view, or on a larger screen', async () => {
    phone(true)
    const { unmount } = renderApp('/')
    await screen.findByRole('heading', { name: /propert/ })
    scrollFar()
    expect(button()).toBeNull()
    unmount()
    phone(false)
    renderApp('/?view=list')
    await screen.findByRole('heading', { name: /propert/ })
    scrollFar()
    expect(button()).toBeNull()
  })
})

describe('housing for a group, in plain words', () => {
  it('a link with a group shows only that group, ticks it, and Reset clears it', async () => {
    const seniors = properties.filter((p) => p.propertyType === 'Senior')
    expect(seniors.length).toBeGreaterThan(0)
    renderApp('/?for=seniors')
    await screen.findByRole('heading', { name: new RegExp(`^${seniors.length} propert`) })
    expect(screen.getByLabelText('Seniors')).toBeChecked()
    expect(document.querySelectorAll('.property-item')).toHaveLength(seniors.length)
    await userEvent.click(screen.getAllByRole('button', { name: 'Reset' })[0])
    await screen.findByRole('heading', { name: new RegExp(`^${properties.length} propert`) })
    expect(screen.getByLabelText('Seniors')).not.toBeChecked()
  })

  it('choosing a group changes the list and the address', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: new RegExp(`^${properties.length} propert`) })
    await userEvent.click(screen.getByLabelText('Veterans'))
    const veterans = properties.filter((p) => p.propertyType === 'Veterans').length
    await screen.findByRole('heading', { name: new RegExp(`^${veterans} propert`) })
  })
})

describe('the table view', () => {
  const original = window.matchMedia
  const phone = (on: boolean) => {
    window.matchMedia = vi.fn(
      () => ({ matches: on, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
    ) as typeof window.matchMedia
  }
  afterEach(() => {
    window.matchMedia = original
  })
  const where = () => screen.getByTestId('where').textContent
  const loadedTable = () => screen.findByRole('table', { name: /affordable rental properties/i })

  it('is a third view, chosen with the layout switch, with every property as a row and no map', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: new RegExp(`^${properties.length} propert`) })
    expect(screen.queryByRole('table')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Table' }))
    const table = await loadedTable()
    expect(within(table).getAllByRole('row')).toHaveLength(properties.length + 1)
    expect(where()).toContain('view=table')
    expect(screen.queryByRole('region', { name: 'Map of affordable housing properties' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Map and list' }))
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByRole('region', { name: 'Map of affordable housing properties' })).toBeInTheDocument()
  })

  it('sorts by a column heading and keeps that in the address', async () => {
    renderApp('/?view=table')
    const table = await loadedTable()
    await userEvent.click(within(table).getByRole('button', { name: /Units/ }))
    expect(where()).toContain('tsort=units%3Adesc')
    const units = within(table).getAllByRole('row').slice(1).map((r) => Number(r.querySelectorAll('td')[3]?.textContent))
    expect(units).toEqual([...units].sort((x, y) => y - x))
  })

  it('shares the search and filters with the other views', async () => {
    const seniors = properties.filter((p) => p.propertyType === 'Senior')
    renderApp('/?view=table&for=seniors')
    const table = await loadedTable()
    expect(within(table).getAllByRole('row')).toHaveLength(seniors.length + 1)
  })

  it('downloads exactly the rows on screen as a CSV, with a header', async () => {
    const created: Blob[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    URL.createObjectURL = vi.fn((b: Blob | MediaSource) => {
      created.push(b as Blob)
      return 'blob:x'
    })
    URL.revokeObjectURL = vi.fn()
    try {
      renderApp('/?view=table&for=seniors')
      await loadedTable()
      await userEvent.click(screen.getByRole('button', { name: 'Download CSV' }))
      const seniors = properties.filter((p) => p.propertyType === 'Senior')
      const text = await created[0].text()
      expect(text.replace('﻿', '').trimEnd().split('\r\n')).toHaveLength(seniors.length + 1)
      expect(click).toHaveBeenCalled()
    } finally {
      click.mockRestore()
    }
  })

  it('is for larger screens: a phone gets the map, and no layout switch', async () => {
    phone(true)
    renderApp('/?view=table')
    await screen.findByRole('heading', { name: /propert/ })
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Table' })).toBeNull()
  })

  it('opens a property over the table and steps through the table\'s order', async () => {
    renderApp('/?view=table')
    const table = await loadedTable()
    await userEvent.click(within(table).getAllByRole('link', { name: /./ })[0])
    expect(where()).toMatch(/^\/property\//)
    expect(screen.getByRole('link', { name: /^Next/ })).toBeInTheDocument()
  })
})

describe('the map area in the address', () => {
  const heading = (n: number) => screen.findByRole('heading', { name: `${n} in this map area` })
  const first = properties[0]
  const around = `${(first.lat as number) - 0.0005},${(first.lng as number) - 0.0005},${(first.lat as number) + 0.0005},${(first.lng as number) + 0.0005}`
  const inBox = properties.filter(
    (p) => p.lat !== null && p.lng !== null && p.lat >= (first.lat as number) - 0.0005 && p.lat <= (first.lat as number) + 0.0005 && p.lng >= (first.lng as number) - 0.0005 && p.lng <= (first.lng as number) + 0.0005,
  )

  it('puts the area in the address when "Search this area" is pressed', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    await userEvent.click(screen.getByRole('button', { name: 'pan map' }))
    await userEvent.click(screen.getByRole('button', { name: 'Search this area' }))
    expect(decodeURIComponent(screen.getByTestId('where').textContent ?? '')).toMatch(/^\/\?area=[-\d.]+,[-\d.]+,[-\d.]+,[-\d.]+$/)
  })

  it('opens a link that has an area already limited to it, and keeps it on first load', async () => {
    renderApp(`/?area=${around}`)
    await heading(inBox.length)
    expect(listNames()).toHaveLength(inBox.length)
    expect(screen.getByTestId('where').textContent).toContain('area=')
  })

  it('"Show all" takes the area out of the address', async () => {
    renderApp(`/?area=${around}`)
    await heading(inBox.length)
    await userEvent.click(within(screen.getByRole('heading', { name: /in this map area/ }).parentElement as HTMLElement).getByRole('button', { name: 'Show all' }))
    expect(screen.getByTestId('where').textContent).not.toContain('area=')
    expect(listNames()).toHaveLength(properties.length)
  })

  it('ignores a damaged area rather than showing an empty list', async () => {
    renderApp('/?area=nonsense')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    expect(listNames()).toHaveLength(properties.length)
  })

  it('keeps the area when the sort changes, but a new search drops it', async () => {
    renderApp(`/?area=${around}`)
    await heading(inBox.length)
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'units')
    expect(screen.getByTestId('where').textContent).toContain('area=')
    await userEvent.type(screen.getByRole('searchbox'), 'a')
    expect(screen.getByTestId('where').textContent).not.toContain('area=')
  })
})

describe('progress on the Favorites page', () => {
  const [a, b, c] = properties
  async function saved() {
    const { setFavorite, saveTracking } = await import('./data/db')
    for (const p of [a, b, c]) await setFavorite(p.id, true)
    await saveTracking({ propertyId: b.id, status: 'applied', date: '2026-11-02', updatedAt: 100 })
    await saveTracking({ propertyId: c.id, status: 'approved', date: '', updatedAt: 200 })
  }
  const names = () => Array.from(document.querySelectorAll('.favorites-screen .property-item strong:first-child')).map((e) => e.textContent)

  it('shows a badge with the status and date on each row that has one', async () => {
    await saved()
    renderApp('/favorites')
    await screen.findByText(/3 of 3 saved places/)
    const badges = Array.from(document.querySelectorAll('.favorites-screen .status-badge')).map((e) => e.textContent)
    expect(badges).toEqual(expect.arrayContaining(['Applied · Nov 2, 2026', 'You were approved']))
    expect(badges).toHaveLength(2)
  })

  it('narrows to one status, and counts each in the menu', async () => {
    await saved()
    renderApp('/favorites')
    await screen.findByText(/3 of 3 saved places/)
    expect(screen.getByRole('option', { name: 'Applied (1)' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Interested (1)' })).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'applied')
    expect(names()).toEqual([b.name])
    expect(screen.getByText(/1 of 3 saved places/)).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'denied')
    expect(screen.getByText('No saved places have that status.')).toBeInTheDocument()
  })

  it('sorts by most recently updated', async () => {
    await saved()
    renderApp('/favorites')
    await screen.findByText(/3 of 3 saved places/)
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'updated')
    expect(names()).toEqual([c.name, b.name, a.name])
  })

  it('prints what is shown, with notes unless the box is cleared', async () => {
    await saved()
    const { addNote } = await import('./data/db')
    await addNote(b.id, 'asked about the waitlist')
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    try {
      renderApp('/favorites')
      await screen.findByText(/3 of 3 saved places/)
      await screen.findByText(/asked about the waitlist/)
      const sheet = document.querySelector('.print-only') as HTMLElement
      expect(within(sheet).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toHaveLength(3)
      expect(sheet).toHaveTextContent('My progress: Applied (Nov 2, 2026)')
      await userEvent.click(screen.getByLabelText('Include my notes'))
      expect(sheet).not.toHaveTextContent('asked about the waitlist')
      await userEvent.click(screen.getByRole('button', { name: 'Print my list' }))
      expect(print).toHaveBeenCalledTimes(1)
    } finally {
      print.mockRestore()
    }
  })
})

// jsdom does no layout, so a scrolling box has no real scroll position; this gives one the page can read and write.
function trackScroll(el: HTMLElement, start: number) {
  let top = start
  Object.defineProperty(el, 'scrollTop', {
    configurable: true,
    get: () => top,
    set: (v: number) => {
      top = v
    },
  })
  return { top: () => top }
}

describe('long lists show a batch at a time', () => {
  const many = Array.from({ length: 250 }, (_, i) => ({ ...properties[0], id: `gen${i}`, name: `Gen ${String(i).padStart(3, '0')}`, propertyType: 'ARO' }))
  const rows = () => document.querySelectorAll('.pane-list .property-item')
  const more = () => screen.getByRole('button', { name: /^Show \d+ more/ })
  const open = async (path = '/') => {
    vi.mocked(fetchProperties).mockResolvedValue(many)
    renderApp(path)
    await screen.findByRole('heading', { name: '250 properties' })
  }
  const where = () => screen.getByTestId('where').textContent

  it('starts with 100 rows, still counts all 250, and adds 100 at a time', async () => {
    await open()
    expect(rows()).toHaveLength(100)
    expect(screen.getByRole('heading', { name: '250 properties' })).toBeInTheDocument()
    await userEvent.click(more())
    expect(rows()).toHaveLength(200)
    await userEvent.click(more())
    expect(rows()).toHaveLength(250)
    expect(screen.queryByRole('button', { name: /^Show \d+ more/ })).toBeNull()
    expect(screen.getByText('Showing 250 of 250 properties')).toBeInTheDocument()
  })

  it('moves focus to the first new row, because the button it was on moves down', async () => {
    await open()
    await userEvent.click(more())
    const first = rows()[100].querySelector('a') as HTMLElement
    expect(first).toHaveFocus()
    expect(first).toHaveTextContent('Gen 100')
  })

  it('starts again from the first batch after a new search', async () => {
    await open()
    await userEvent.click(more())
    expect(rows()).toHaveLength(200)
    await userEvent.type(screen.getByRole('searchbox'), 'Gen 1')
    expect(rows().length).toBeLessThanOrEqual(100)
    await userEvent.clear(screen.getByRole('searchbox'))
    expect(rows()).toHaveLength(100)
  })

  it('shows a property from a link even when it is far down, so its row is there', async () => {
    await open('/property/gen180')
    expect(rows()).toHaveLength(200)
    expect(document.querySelector('[data-property-id="gen180"]')).not.toBeNull()
  })

  it('closing a far-down property puts focus back on its row', async () => {
    await open()
    await userEvent.click(more())
    const link = document.querySelector('[data-property-id="gen150"] a') as HTMLElement
    await userEvent.click(link)
    expect(where()).toContain('/property/gen150')
    await userEvent.click(within(screen.getByRole('region', { name: 'Gen 150' })).getByRole('button', { name: /Close/ }))
    expect(document.querySelector('[data-property-id="gen150"] a')).toHaveFocus()
  })

  it('starts the table again from the first 100 rows when it is re-sorted', async () => {
    await open('/?view=table')
    const table = await screen.findByRole('table')
    await userEvent.click(more())
    expect(within(table).getAllByRole('row')).toHaveLength(201)
    await userEvent.click(within(table).getByRole('button', { name: /^Units/ }))
    expect(within(table).getAllByRole('row')).toHaveLength(101)
  })

  it('does not send a scrolled table back to the top when it is re-sorted (the table\'s sort is not part of its scroll position)', async () => {
    await open('/?view=table')
    const table = await screen.findByRole('table')
    const box = document.querySelector('.table-scroll') as HTMLElement
    const scroll = trackScroll(box, 640)
    await userEvent.click(within(table).getByRole('button', { name: /^Units/ }))
    expect(scroll.top()).toBe(640)
  })

  it('does send it back to the top for a new search', async () => {
    await open('/?view=table')
    await screen.findByRole('table')
    const box = document.querySelector('.table-scroll') as HTMLElement
    const scroll = trackScroll(box, 640)
    await userEvent.type(screen.getByRole('searchbox'), 'Gen 1')
    expect(scroll.top()).toBe(0)
  })

  it('the table shows a batch at a time too, but its CSV has every row', async () => {
    const created: Blob[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    URL.createObjectURL = vi.fn((b: Blob | MediaSource) => {
      created.push(b as Blob)
      return 'blob:x'
    })
    URL.revokeObjectURL = vi.fn()
    try {
      await open('/?view=table')
      const table = await screen.findByRole('table')
      expect(within(table).getAllByRole('row')).toHaveLength(101)
      await userEvent.click(more())
      expect(within(table).getAllByRole('row')).toHaveLength(201)
      await userEvent.click(screen.getByRole('button', { name: 'Download CSV' }))
      const text = await created[0].text()
      expect(text.replace('﻿', '').trimEnd().split('\r\n')).toHaveLength(251)
    } finally {
      click.mockRestore()
    }
  })
})

describe('when nothing matches', () => {
  const gibberish = 'zzzzqqqq'
  const mapMessage = () => screen.queryByText(/No properties match your search and filters\. Change or reset/)

  it('says so on the map and in the list, and Reset brings everything back', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    expect(mapMessage()).toBeNull()
    await userEvent.type(screen.getByRole('searchbox'), gibberish)
    expect(await screen.findByRole('heading', { name: '0 properties' })).toBeInTheDocument()
    expect(mapMessage()).toBeInTheDocument()
    expect(screen.getByText('No properties match your search and filters.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reset search and filters' }))
    expect(await screen.findByRole('heading', { name: `${properties.length} properties` })).toBeInTheDocument()
    expect(mapMessage()).toBeNull()
  })

  it('says it in the table view too', async () => {
    renderApp(`/?view=table&q=${gibberish}`)
    expect(await screen.findByText('No properties match your search and filters.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('says the map area is empty, when other places do match, and Show all clears it', async () => {
    renderApp('/?area=10,10,11,11')
    expect(await screen.findByText('No properties in this map area.')).toBeInTheDocument()
    expect(mapMessage()).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Show all properties' }))
    expect(await screen.findByRole('heading', { name: `${properties.length} properties` })).toBeInTheDocument()
  })
})

describe('saved places the City renamed or removed', () => {
  const [a] = properties
  // Earlier tests leave saved data behind in the shared test database, so start and finish from a clean slate.
  const clean = async () => {
    const { setOrphans } = await import('./data/savedData')
    setOrphans([])
    const { getDb } = await import('./data/db')
    const db = await getDb()
    for (const store of ['favorites', 'notes', 'tracking', 'known'] as const) await db.clear(store)
  }
  beforeEach(clean)
  afterEach(clean)

  it('finds a saved place again under its new id, so it is still a favorite with its progress', async () => {
    const { setFavorite, saveTracking, putKnown } = await import('./data/db')
    await setFavorite('old-id', true)
    await saveTracking({ propertyId: 'old-id', status: 'applied', date: '2026-11-02', updatedAt: 9 })
    await putKnown([{ propertyId: 'old-id', name: 'An Older Name', address: a.address, lat: a.lat, lng: a.lng }])
    renderApp('/favorites')
    // The place is found again after the data loads and the saved details are checked, which takes a moment.
    expect(await screen.findByText(/1 of 1 saved place/, {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getAllByText(a.name).length).toBeGreaterThan(0)
    await waitFor(() => expect(document.querySelector('.favorites-screen .status-badge')?.textContent).toBe('Applied · Nov 2, 2026'), { timeout: 5000 })
    expect(screen.queryByText(/no longer in the City's list/)).toBeNull()
  })

  it('lists a saved place that cannot be found, and says its notes are kept', async () => {
    const { setFavorite, putKnown } = await import('./data/db')
    await setFavorite('ghost-id', true)
    await setFavorite(a.id, true)
    await putKnown([{ propertyId: 'ghost-id', name: 'Vanished Court', address: '404 Nowhere Ave.', lat: 10, lng: 10 }])
    renderApp('/favorites')
    const notice = await screen.findByRole('region', { name: /no longer in the City's list/ })
    expect(notice).toHaveTextContent('Vanished Court, 404 Nowhere Ave.')
    expect(notice).toHaveTextContent(/notes and progress are kept/)
  })
})

describe('announcements for screen reader users', () => {
  const spoken = () => document.querySelector('[data-announcer]')?.textContent
  const clean = async () => {
    const { getDb } = await import('./data/db')
    const db = await getDb()
    for (const store of ['favorites', 'notes', 'tracking', 'known'] as const) await db.clear(store)
  }
  beforeEach(clean)
  afterEach(clean)

  it('says what the count says, and why, when a search matches nothing', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    await userEvent.type(screen.getByRole('searchbox'), 'zzzzqqqq')
    const status = await screen.findByText(/^0 of \d+$/)
    expect(status.closest('[role="status"]')?.textContent).toContain('No properties match your search and filters.')
  })

  it('says which column the table is sorted by after a heading is pressed', async () => {
    renderApp('/?view=table')
    const table = await screen.findByRole('table')
    await userEvent.click(within(table).getByRole('button', { name: /Units/ }))
    await waitFor(() => expect(spoken()).toBe('Sorted by Units, descending.'))
    await userEvent.click(within(table).getByRole('button', { name: /Units/ }))
    await waitFor(() => expect(spoken()).toBe('Sorted by Units, ascending.'))
  })

  it('says when a place is added to favorites from the list', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: `${properties.length} properties` })
    await userEvent.click(screen.getAllByRole('button', { name: /^Add .* to favorites$/ })[0])
    await waitFor(() => expect(spoken()).toMatch(/^Added .* to favorites\.$/))
  })
})

describe('landmark names', () => {
  it('gives each navigation its own name, and none that repeats the name of another landmark (a navigation called "Main" sounds like the main content area)', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: new RegExp(`^${properties.length} propert`) })
    const names = screen.getAllByRole('navigation').map((n) => n.getAttribute('aria-label'))
    expect(names).toEqual(['Primary', 'Footer'])
    const landmarkWords = ['main', 'banner', 'navigation', 'contentinfo', 'region', 'search', 'form']
    for (const name of names) expect(landmarkWords).not.toContain((name ?? '').toLowerCase())
  })
})

// A safety net for the Explore page: its address handling and its error screen, which nothing else exercised.
describe('the Explore page keeps your view, sort and settings', () => {
  const original = window.matchMedia
  const phone = (on: boolean) => {
    window.matchMedia = vi.fn(
      () => ({ matches: on, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
    ) as typeof window.matchMedia
  }
  afterEach(() => {
    window.matchMedia = original
  })
  const where = () => decodeURIComponent(screen.getByTestId('where').textContent ?? '')
  const ready = () => screen.findByRole('heading', { name: new RegExp(`^${properties.length} propert`) })

  describe('the Map and List buttons on a phone', () => {
    it('start on Map, and List puts view=list in the address while Map takes it out again', async () => {
      phone(true)
      renderApp('/')
      await ready()
      const group = screen.getByRole('group', { name: 'View' })
      const map = within(group).getByRole('button', { name: 'Map' })
      const list = within(group).getByRole('button', { name: 'List' })
      expect(map).toHaveAttribute('aria-pressed', 'true')
      expect(list).toHaveAttribute('aria-pressed', 'false')
      await userEvent.click(list)
      expect(where()).toBe('/?view=list')
      expect(list).toHaveAttribute('aria-pressed', 'true')
      expect(map).toHaveAttribute('aria-pressed', 'false')
      expect(document.querySelector('.explore')).toHaveClass('view-list')
      await userEvent.click(map)
      expect(where()).toBe('/')
      expect(document.querySelector('.explore')).toHaveClass('view-map')
    })

    it('keep the sort and the filters while switching', async () => {
      phone(true)
      renderApp('/?sort=units&for=seniors')
      await screen.findByRole('group', { name: 'View' })
      await userEvent.click(screen.getByRole('button', { name: 'List' }))
      expect(where()).toContain('sort=units')
      expect(where()).toContain('for=seniors')
      expect(where()).toContain('view=list')
      await userEvent.click(screen.getByRole('button', { name: 'Map' }))
      expect(where()).toContain('sort=units')
      expect(where()).toContain('for=seniors')
      expect(where()).not.toContain('view=')
    })
  })

  describe('changing a filter or the search', () => {
    it('stays on the List view and keeps the sort on a phone', async () => {
      phone(true)
      renderApp('/?view=list&sort=units')
      await screen.findByRole('group', { name: 'View' })
      await userEvent.type(screen.getByRole('searchbox'), 'a')
      expect(where()).toContain('view=list')
      expect(where()).toContain('sort=units')
      expect(where()).toContain('q=a')
    })

    it('stays in the table and keeps both sorts on a larger screen', async () => {
      phone(false)
      renderApp('/?view=table&sort=units&tsort=units%3Aasc')
      await screen.findByRole('table')
      await userEvent.type(screen.getByRole('searchbox'), 'a')
      expect(where()).toContain('view=table')
      expect(where()).toContain('sort=units')
      expect(where()).toContain('tsort=units:asc')
      expect(where()).toContain('q=a')
    })

    it('drops a map area but keeps the view', async () => {
      phone(true)
      renderApp('/?view=list&area=10,10,11,11')
      await screen.findByRole('group', { name: 'View' })
      await userEvent.type(screen.getByRole('searchbox'), 'a')
      expect(where()).toContain('view=list')
      expect(where()).not.toContain('area=')
    })
  })

  describe('a table sorted by distance with no location', () => {
    it('falls back to the name order, with no Distance column, instead of an unsorted table', async () => {
      phone(false)
      renderApp('/?view=table&tsort=distance%3Aasc')
      const table = await screen.findByRole('table')
      expect(within(table).queryByRole('columnheader', { name: /Distance/ })).toBeNull()
      expect(within(table).getByRole('columnheader', { name: /^Name/ })).toHaveAttribute('aria-sort', 'ascending')
      const names = within(table).getAllByRole('rowheader').map((h) => h.textContent ?? '')
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })))
    })
  })

  describe('the Map and list and Table buttons on a larger screen', () => {
    it('keep the filters, the group and the sort while switching, and put view=table in and out', async () => {
      phone(false)
      renderApp('/?for=seniors&sort=units')
      await screen.findByRole('button', { name: 'Table' })
      await userEvent.click(screen.getByRole('button', { name: 'Table' }))
      expect(where()).toContain('view=table')
      expect(where()).toContain('for=seniors')
      expect(where()).toContain('sort=units')
      await userEvent.click(screen.getByRole('button', { name: 'Map and list' }))
      expect(where()).not.toContain('view=')
      expect(where()).toContain('for=seniors')
      expect(where()).toContain('sort=units')
    })
  })

  describe('when the housing data cannot be loaded', () => {
    afterEach(async () => {
      const { getDb } = await import('./data/db')
      await (await getDb()).clear('cache')
    })

    it('says so, and "Try again" loads it', async () => {
      // An earlier visit may have left a saved copy, which would be used instead of an error.
      const { getDb } = await import('./data/db')
      await (await getDb()).clear('cache')
      vi.mocked(fetchProperties).mockRejectedValue(new Error('portal down'))
      renderApp('/')
      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('Could not load housing data: portal down')
      expect(alert).toHaveTextContent("The City's data service may be temporarily unavailable")
      vi.mocked(fetchProperties).mockResolvedValue(properties)
      await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }))
      await ready()
      expect(screen.queryByRole('alert')).toBeNull()
    })

    it('says so on the Favorites page too, with the same hint', async () => {
      const { getDb } = await import('./data/db')
      await (await getDb()).clear('cache')
      vi.mocked(fetchProperties).mockRejectedValue(new Error('portal down'))
      renderApp('/favorites')
      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('Could not load housing data: portal down')
      expect(alert).toHaveTextContent("The City's data service may be temporarily unavailable")
    })

    it('uses the saved copy instead of showing an error, when there is one', async () => {
      const { writeCache } = await import('./data/db')
      await writeCache(properties)
      vi.mocked(fetchProperties).mockRejectedValue(new Error('portal down'))
      renderApp('/')
      await ready()
      expect(screen.queryByRole('alert')).toBeNull()
    })
  })
})
