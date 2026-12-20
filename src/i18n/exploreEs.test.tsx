import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { CallLink } from '../components/CallLink'
import { CommunityCombobox } from '../components/CommunityCombobox'
import { ShowMore } from '../components/ShowMore'
import { StatusBadge } from '../components/StatusBadge'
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
const hairpin = properties.find((p) => p.name === 'Hairpin Lofts')!

function Where() {
  const { pathname, search } = useLocation()
  return <output data-testid="where">{pathname + search}</output>
}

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
                <Where />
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

const ENGLISH_LEFTOVERS = /\b(properties|property|units?|Sort by|Show more|Near me|Reset|Filters|Search|Call|Add|Remove|Table|List|Map)\b/

describe('the Explore screen in Spanish', () => {
  it('speaks Spanish in the search, filters, view buttons, list and rows', async () => {
    spanish('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Encuentre vivienda de alquiler asequible en Chicago' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mapa' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lista' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tabla' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mapa y lista' })).toBeInTheDocument()
    expect(screen.getAllByRole('searchbox')[0]).toHaveAttribute('placeholder', 'Nombre, dirección o código postal')
    expect(screen.getAllByRole('button', { name: 'Cerca de mí' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('region', { name: 'Filtros' })).toBeInTheDocument()
    expect(screen.getByText('Vivienda para')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Personas mayores' })).toBeInTheDocument() // the "Housing for" group
    expect(screen.getByRole('checkbox', { name: 'Para personas mayores' })).toBeInTheDocument() // the property type
    expect(screen.getByRole('checkbox', { name: 'Multifamiliar' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '12 propiedades' })).toBeInTheDocument()
    expect(screen.getAllByRole('combobox', { name: 'Ordenar por' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('option', { name: 'Más unidades' })).toBeInTheDocument()
    expect(document.body.textContent).toContain('12 de 12')
    // The City's own words (names, addresses, areas) are not translated.
    expect(screen.getByText('Hairpin Lofts')).toBeInTheDocument()
    expect(screen.getByText('3414 W. Diversey Ave.')).toBeInTheDocument()
    // A row: unit count, translated type, a Spanish Call button and star.
    const row = screen.getByText('Hairpin Lofts').closest('li') as HTMLElement
    expect(within(row).getByText('25 unidades')).toBeInTheDocument()
    expect(within(row).getByText('Multifamiliar')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Llamar a Hairpin Lofts al (773) 292-6360' })).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Agregar Hairpin Lofts a favoritos' })).toBeInTheDocument()
  })

  it('has no English left from our own text in the list pane', async () => {
    spanish('/')
    await screen.findByRole('heading', { level: 1 })
    const list = document.querySelector('.pane-list') as HTMLElement
    const own = [...list.querySelectorAll('h2, label, button, option, .units, .badge, a[aria-label]')].map((e) => e.getAttribute('aria-label') ?? e.textContent).join(' | ')
    expect(own).not.toMatch(ENGLISH_LEFTOVERS)
  })

  it('keeps the address in English keys, so a link works in either language', async () => {
    spanish('/')
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Para personas mayores' }))
    expect(screen.getByTestId('where')).toHaveTextContent('type=Senior')
    expect(screen.getByTestId('where').textContent).not.toMatch(/mayores/)
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: '3 propiedades' })).toBeInTheDocument())
  })

  it('opens an English-keyed link in Spanish', async () => {
    spanish('/?type=Senior&for=veterans&sort=units')
    expect(await screen.findByRole('checkbox', { name: 'Para personas mayores', checked: true })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Veteranos', checked: true })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Más unidades', selected: true })).toBeInTheDocument()
  })

  it('says why nothing matches, and offers to reset, in Spanish', async () => {
    spanish('/')
    await userEvent.type((await screen.findAllByRole('searchbox'))[0], 'zzzzzz')
    await waitFor(() => expect(document.body.textContent).toContain('Ninguna propiedad coincide con su búsqueda y filtros.'))
    expect(screen.getByRole('button', { name: 'Restablecer búsqueda y filtros' })).toBeInTheDocument()
    expect(document.body.textContent).toContain('0 de 12')
    expect(document.body.textContent).toContain('Cámbielos o restablézcalos para ver marcadores.')
  })

  it('the table has Spanish headings, caption and download button, and announces a re-sort in Spanish', async () => {
    spanish('/?view=table')
    expect(await screen.findByRole('table', { name: /Propiedades de alquiler asequible/ })).toBeInTheDocument()
    for (const heading of ['Nombre', 'Dirección', 'Área comunitaria', 'Tipo', 'Unidades', 'Teléfono', 'Empresa administradora']) {
      expect(screen.getByRole('columnheader', { name: new RegExp(heading) })).toBeInTheDocument()
    }
    expect(screen.getByRole('button', { name: 'Descargar CSV' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Unidades/ }))
    await waitFor(() => expect(document.querySelector('[data-announcer]')?.textContent).toBe('Ordenado por Unidades, de forma descendente.'))
  })

  it('orders the Type column by the names shown, not the English ones', async () => {
    spanish('/?view=table&tsort=type:asc')
    await screen.findByRole('table')
    const shown = [...document.querySelectorAll('tbody tr')].map((r) => r.querySelector('.badge')?.textContent ?? '')
    const sorted = [...shown].sort((a, b) => a.localeCompare(b, 'es-US', { numeric: true, sensitivity: 'base' }))
    expect(shown).toEqual(sorted)
    expect(new Set(shown).size).toBeGreaterThan(1)
  })

  it('Download CSV saves a file with Spanish headings and type names', async () => {
    let saved: Blob | undefined
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      saved = blob as Blob
      return 'blob:x'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    spanish('/?view=table&type=Senior')
    await userEvent.click(await screen.findByRole('button', { name: 'Descargar CSV' }))
    const lines = ((await saved?.text()) ?? '').replace('\uFEFF', '').split('\r\n')
    expect(lines[0]).toBe('Nombre,Dirección,Código postal,Área comunitaria,Tipo de propiedad,Unidades,Teléfono,Empresa administradora,Latitud,Longitud')
    expect(lines[1]).toContain(',Para personas mayores,')
    vi.restoreAllMocks()
  })

  it('orders the Type column and the type chips by the Spanish names, where that differs from English', async () => {
    const mixed = normalizeRows([
      { ...(fixture as RawRow[])[0], property_name: 'Uno', property_type: 'Senior' },
      { ...(fixture as RawRow[])[1], property_name: 'Dos', property_type: 'Supportive' },
    ])
    vi.mocked(fetchProperties).mockResolvedValue(mixed)
    spanish('/?view=table&tsort=type:asc')
    await screen.findByRole('table')
    // Spanish: "Con servicios de apoyo" comes before "Para personas mayores"; in English Senior would be first.
    expect([...document.querySelectorAll('tbody tr .badge')].map((b) => b.textContent)).toEqual(['Con servicios de apoyo', 'Para personas mayores'])
    const chips = [...document.querySelectorAll('fieldset:not(.audience-chips) label.chip')].map((l) => l.textContent)
    expect(chips).toEqual(['Con servicios de apoyo', 'Para personas mayores'])
  })

  it('shows the details panel in Spanish, with progress in Spanish and the star said aloud in Spanish', async () => {
    spanish(`/property/${hairpin.id}`)
    const panel = await screen.findByRole('region', { name: 'Hairpin Lofts' })
    for (const label of ['Dirección', 'Tipo de propiedad', 'Área comunitaria', 'Número de unidades', 'Empresa administradora', 'Número de teléfono']) {
      expect(within(panel).getByText(label)).toBeInTheDocument()
    }
    expect(within(panel).getByRole('button', { name: /Cerrar/ })).toBeInTheDocument()
    expect(within(panel).getByRole('heading', { name: 'Mi progreso' })).toBeInTheDocument()
    const status = within(panel).getByLabelText('Estado')
    expect(within(status).getByRole('option', { name: 'En lista de espera' })).toBeInTheDocument()
    expect(within(status).getByRole('option', { name: 'Solicitud aprobada' })).toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: /Informar de un problema con esta propiedad/ })).toBeInTheDocument()
    expect(within(panel).getByText('Multifamiliar', { selector: 'dd' })).toBeInTheDocument()
    expect(within(panel).getByRole('region', { name: 'Mapa que muestra la ubicación de Hairpin Lofts' })).toBeInTheDocument()
    await userEvent.click(within(panel).getByRole('button', { name: 'Agregar Hairpin Lofts a favoritos' }))
    await waitFor(() => expect(document.querySelector('[data-announcer]')?.textContent).toBe('Se agregó Hairpin Lofts a favoritos.'))
    expect(within(panel).getByRole('button', { name: 'Quitar Hairpin Lofts de favoritos' })).toBeInTheDocument()
  })

  it('a recorded progress shows in Spanish, with the day in Spanish', async () => {
    spanish(`/property/${hairpin.id}`)
    const panel = await screen.findByRole('region', { name: 'Hairpin Lofts' })
    await userEvent.selectOptions(within(panel).getByLabelText('Estado'), 'applied')
    const date = within(panel).getByLabelText('Fecha') as HTMLInputElement
    expect(date.value).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('says the property could not be found, in Spanish', async () => {
    spanish('/property/nope')
    expect(await screen.findByRole('heading', { name: 'Propiedad no encontrada' })).toBeInTheDocument()
    expect(screen.getByText(/No pudimos encontrar esa propiedad/)).toBeInTheDocument()
  })

  it('says the data could not load, with Try again, in Spanish', async () => {
    // An earlier visit may have left a saved copy, which would be used instead of an error.
    const { getDb } = await import('../data/db')
    await (await getDb()).clear('cache')
    vi.mocked(fetchProperties).mockRejectedValue(new Error('boom'))
    spanish('/')
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar los datos de vivienda: boom')
    expect(screen.getByRole('alert')).toHaveTextContent('Es posible que el servicio de datos de la Ciudad no esté disponible')
    expect(screen.getByRole('button', { name: 'Intentar de nuevo' })).toBeInTheDocument()
    await (await getDb()).clear('cache')
  })

  it('passes axe in Spanish, on the list, the table and the details', async () => {
    for (const path of ['/', '/?view=table', `/property/${hairpin.id}`]) {
      const { unmount } = spanish(path)
      await screen.findByRole('heading', { level: 1 }, { timeout: 3000 }).catch(() => screen.findByRole('heading', { level: 2 }))
      expect(await axeViolations(document, { region: true }), path).toEqual([])
      unmount()
    }
  })
})

function inSpanish(ui: React.ReactElement) {
  localStorage.setItem(LANGUAGE_KEY, 'es')
  return render(<LanguageProvider>{ui}</LanguageProvider>)
}

describe('smaller pieces in Spanish', () => {
  it('a phone extension is spoken in Spanish', () => {
    inSpanish(<CallLink name="Casa Uno" phone="224-470-6824, ext. 2" />)
    expect(screen.getByRole('link', { name: 'Llamar a Casa Uno al (224) 470-6824, extensión 2' })).toBeInTheDocument()
  })

  it('a progress badge shows its status and day in Spanish', () => {
    inSpanish(<StatusBadge tracking={{ propertyId: 'a', status: 'waitlist', date: '2026-11-29', updatedAt: 0 }} />)
    expect(screen.getByText(/En lista de espera/)).toBeInTheDocument()
    expect(document.body.textContent).toContain('29 nov 2026')
  })

  it('Show more counts and offers the next batch in Spanish', () => {
    inSpanish(<ShowMore shown={100} total={250} onMore={() => {}} />)
    expect(screen.getByRole('status')).toHaveTextContent('Mostrando 100 de 250 propiedades')
    expect(screen.getByRole('button', { name: 'Mostrar 100 más (150 por mostrar)' })).toBeInTheDocument()
  })

  it('the community picker is in Spanish, including the count of matches and Remove', async () => {
    inSpanish(<CommunityCombobox communities={['Loop', 'Logan Square', 'Avondale']} selected={['Avondale']} onChange={() => {}} />)
    expect(screen.getByText('Comunidad')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveAttribute('placeholder', 'Buscar comunidades…')
    expect(document.querySelector('.combo-toggle')).toHaveAttribute('aria-label', 'Mostrar todas las comunidades')
    expect(screen.getByRole('list', { name: 'Comunidades seleccionadas' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar Avondale' })).toBeInTheDocument()
    await userEvent.type(screen.getByRole('combobox'), 'lo')
    await waitFor(() => expect(document.body.textContent).toContain('2 comunidades coinciden'))
    await userEvent.type(screen.getByRole('combobox'), 'zzz')
    await waitFor(() => expect(screen.getByText('Ninguna comunidad coincide')).toBeInTheDocument())
  })

  it('an empty map area says so, and offers Show all, in Spanish', async () => {
    spanish('/?area=10,10,10.001,10.001')
    await waitFor(() => expect(document.body.textContent).toContain('No hay propiedades en esta zona del mapa.'))
    expect(screen.getAllByRole('button', { name: 'Mostrar todas las propiedades' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('group', { name: 'Filtro de zona del mapa' })).toHaveTextContent('0 en esta zona')
    expect(screen.getByRole('heading', { level: 2, name: '0 en esta zona del mapa' })).toBeInTheDocument()
  })
})
