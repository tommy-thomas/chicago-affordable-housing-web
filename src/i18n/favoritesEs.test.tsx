import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { BackupPanel } from '../components/BackupPanel'
import { Notes } from '../components/Notes'
import { PrintableList } from '../components/PrintableList'
import { BackupError, parseBackup } from '../data/backup'
import { normalizeRows, type RawRow } from '../data/api'
import { propertiesToCsv } from '../data/csv'
import { addNote, getDb, listNotes, putKnown, saveTracking, setFavorite } from '../data/db'
import { setOrphans } from '../data/savedData'
import { FavoritesProvider } from '../hooks/FavoritesProvider'
import { NearMeProvider } from '../hooks/NearMeProvider'
import { TrackingProvider } from '../hooks/TrackingProvider'
import fixture from '../test/fixture.json'
import { axeViolations } from '../test/axe'
import { en } from './en'
import { es } from './es'
import { LanguageProvider } from './LanguageProvider'
import { LANGUAGE_KEY } from './languages'

vi.mock('../data/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../data/api')>()),
  fetchProperties: vi.fn(),
}))
vi.mock('../components/PropertyMap', () => ({ PropertyMap: () => <div role="region" aria-label="map" /> }))

import { fetchProperties } from '../data/api'

const properties = normalizeRows(fixture as RawRow[])
const [a, b, c] = properties

async function clearSaved() {
  const db = await getDb()
  for (const store of ['favorites', 'notes', 'tracking', 'known'] as const) await db.clear(store)
}

function spanishApp(path: string) {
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

function inSpanish(ui: React.ReactElement) {
  localStorage.setItem(LANGUAGE_KEY, 'es')
  return render(
    <LanguageProvider>
      <FavoritesProvider>{ui}</FavoritesProvider>
    </LanguageProvider>,
  )
}

beforeEach(async () => {
  vi.mocked(fetchProperties).mockResolvedValue(properties)
  await clearSaved()
})
afterEach(async () => {
  localStorage.clear()
  document.documentElement.lang = ''
  act(() => setOrphans([]))
  await clearSaved()
})

describe('the Favorites page in Spanish', () => {
  async function saved() {
    for (const p of [a, b, c]) await setFavorite(p.id, true)
    await saveTracking({ propertyId: b.id, status: 'applied', date: '2026-11-02', updatedAt: 100 })
    await saveTracking({ propertyId: c.id, status: 'approved', date: '', updatedAt: 200 })
  }

  it('has a Spanish title, heading, filters, count, badges and print section', async () => {
    await saved()
    spanishApp('/favorites')
    expect(await screen.findByRole('heading', { level: 1, name: 'Lugares favoritos' })).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Favoritos | Chicago Housing Finder'))
    expect(screen.getByLabelText('Mostrar')).toBeInTheDocument()
    const status = screen.getByLabelText('Mostrar')
    expect(within(status).getByRole('option', { name: 'Todos los lugares guardados (3)' })).toBeInTheDocument()
    expect(within(status).getByRole('option', { name: 'Solicité (1)' })).toBeInTheDocument()
    expect(within(status).getByRole('option', { name: 'Solicitud aprobada (1)' })).toBeInTheDocument()
    expect(within(status).getByRole('option', { name: 'Me interesa (1)' })).toBeInTheDocument()
    const sort = screen.getByLabelText('Ordenar por')
    expect(within(sort).getByRole('option', { name: 'Nombre (A–Z)' })).toBeInTheDocument()
    expect(within(sort).getByRole('option', { name: 'Actualizados recientemente' })).toBeInTheDocument()
    expect(screen.getByText('3 de 3 lugares guardados')).toBeInTheDocument()
    // Choosing a status narrows the list; "all" and the summary still count every saved place.
    await userEvent.selectOptions(status, 'applied')
    expect(await screen.findByText('1 de 3 lugares guardados')).toBeInTheDocument()
    expect(within(status).getByRole('option', { name: 'Todos los lugares guardados (3)' })).toBeInTheDocument()
    await userEvent.selectOptions(status, 'all')
    // The day on a badge is in Spanish.
    expect(document.body.textContent).toContain('2 nov 2026')
    expect(screen.getByRole('heading', { name: 'Imprimir o guardar como PDF' })).toBeInTheDocument()
    expect(screen.getByLabelText('Incluir mis notas')).toBeChecked()
    expect(screen.getByRole('button', { name: 'Imprimir mi lista' })).toBeEnabled()
    expect(screen.getByRole('heading', { name: 'Copia de seguridad y restauración' })).toBeInTheDocument()
  })

  it('says there are no favorites yet, and says the singular correctly', async () => {
    spanishApp('/favorites')
    expect(await screen.findByText('Aún no tiene favoritos. Toque la estrella en una propiedad para guardarla.')).toBeInTheDocument()
  })

  it('says one saved place in the singular, and when no place has the chosen status', async () => {
    await setFavorite(a.id, true)
    spanishApp('/favorites')
    expect(await screen.findByText('1 de 1 lugar guardado')).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Mostrar'), 'denied')
    expect(await screen.findByText('Ningún lugar guardado tiene ese estado.')).toBeInTheDocument()
  })

  it('lists places the City no longer has, in the singular and the plural, in Spanish', async () => {
    // Saved places that are not in the City's list, with no match by name, address or location: the website finds them itself.
    await setFavorite(a.id, true)
    await setFavorite('gone1', true)
    await putKnown([{ propertyId: 'gone1', name: 'Casa Vieja', address: '1 Main St', lat: null, lng: null }])
    const first = spanishApp('/favorites')
    expect(await screen.findByRole('heading', { name: 'Lugares guardados que ya no están en la lista de la Ciudad' })).toBeInTheDocument()
    expect(screen.getByText(/ya no tiene un lugar que usted guardó/)).toBeInTheDocument()
    expect(screen.getByText(/Puede haber cambiado de nombre o haber sido eliminado\./)).toBeInTheDocument()
    expect(screen.getByText('Casa Vieja, 1 Main St')).toBeInTheDocument()
    first.unmount()
    await setFavorite('gone2', true)
    spanishApp('/favorites')
    expect(await screen.findByText(/ya no tiene 2 lugares que usted guardó/)).toBeInTheDocument()
    expect(screen.getByText(/Pueden haber cambiado de nombre o haber sido eliminados\./)).toBeInTheDocument()
    expect(screen.getByText('Un lugar guardado (sin detalles disponibles)')).toBeInTheDocument()
  })

  it('passes axe in Spanish', async () => {
    await saved()
    spanishApp('/favorites')
    await screen.findByRole('heading', { level: 1, name: 'Lugares favoritos' })
    expect(await axeViolations(document, { region: true })).toEqual([])
  })
})

describe('Notes in Spanish', () => {
  it('adds, restores a draft, edits and deletes a note with Spanish words', async () => {
    const first = inSpanish(<Notes propertyId="p1" />)
    expect(screen.getByRole('heading', { name: 'Notas' })).toBeInTheDocument()
    expect(screen.getByText('Las notas se guardan solo en este navegador.')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Agregar una nota'), 'Llamar el lunes')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled()
    first.unmount()
    inSpanish(<Notes propertyId="p1" />)
    // The unsaved draft comes back, and says so.
    expect(await screen.findByText('Se restauró un borrador sin guardar. Presione Guardar para conservarlo.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await screen.findByText('Llamar el lunes')
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(screen.getByLabelText('Editar nota')).toHaveValue('Llamar el lunes')
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(screen.queryByText('Llamar el lunes')).not.toBeInTheDocument())
    expect(await listNotes('p1')).toHaveLength(0)
  })

  it('shows a note\'s time in Spanish', async () => {
    await addNote('p2', 'Hola')
    inSpanish(<Notes propertyId="p2" />)
    await screen.findByText('Hola')
    // Spanish (US) writes 24-hour-or-"p. m." times with the day first; English would write "AM"/"PM" after a month-first date.
    const stamp = document.querySelector('ul.notes .muted')?.textContent ?? ''
    expect(stamp).toBe(new Date(Number((await listNotes('p2'))[0].postedDate)).toLocaleString('es-US'))
    expect(stamp).not.toBe(new Date(Number((await listNotes('p2'))[0].postedDate)).toLocaleString('en-US'))
  })
})

describe('the backup panel in Spanish', () => {
  const file = (obj: unknown) => new File([typeof obj === 'string' ? obj : JSON.stringify(obj)], 'copia.json', { type: 'application/json' })
  const panel = () => inSpanish(<BackupPanel properties={[]} />)

  it('speaks Spanish: heading, explanation, buttons', () => {
    panel()
    expect(screen.getByRole('heading', { name: 'Copia de seguridad y restauración' })).toBeInTheDocument()
    expect(screen.getByText(/Sus favoritos, notas y progreso se guardan solo en este navegador/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exportar favoritos, notas y progreso' })).toBeInTheDocument()
    expect(screen.getByLabelText('Importar desde un archivo')).toBeInTheDocument()
  })

  it('reports an import in Spanish, with plurals, progress and skipped duplicates', async () => {
    panel()
    await userEvent.upload(
      screen.getByLabelText('Importar desde un archivo'),
      file({
        app: 'chicago-affordable-housing', version: 1,
        favorites: [{ id: 'f1' }, { id: 'f2' }],
        notes: [{ propertyId: 'f1', text: 'hola', postedDate: 42 }],
        tracking: [{ propertyId: 'f1', status: 'called', date: '2026-11-01', updatedAt: 1 }],
      }),
    )
    expect(await screen.findByText('Se importaron 2 favoritos nuevos y 1 nota nueva y el progreso de 1 lugar.')).toBeInTheDocument()
    // The same file again: nothing new, and the duplicate note is reported.
    await userEvent.upload(
      screen.getByLabelText('Importar desde un archivo'),
      file({ app: 'chicago-affordable-housing', version: 1, favorites: [{ id: 'f1' }], notes: [{ propertyId: 'f1', text: 'hola', postedDate: 42 }] }),
    )
    expect(await screen.findByText('Se importaron 0 favoritos nuevos y 0 notas nuevas (1 nota duplicada omitida).')).toBeInTheDocument()
  })

  it.each([
    ['not JSON', '{oops', 'Este archivo no es un JSON válido.'],
    ['not a backup', { hello: 'world' }, 'Este no es un archivo de copia de seguridad de Chicago Housing Finder.'],
    ['newer version', { app: 'chicago-affordable-housing', version: 2, favorites: [], notes: [] }, 'Esta copia de seguridad fue creada por una versión más nueva de este sitio web y no se puede leer.'],
    ['missing lists', { app: 'chicago-affordable-housing', version: 1 }, 'Al archivo de copia de seguridad le faltan los favoritos o las notas.'],
    ['bad note', { app: 'chicago-affordable-housing', version: 1, favorites: [], notes: [{ propertyId: 'a', text: 5, postedDate: 1 }] }, 'El archivo contiene una nota no válida.'],
  ])('says why a file was refused, in Spanish: %s', async (_name, contents, message) => {
    panel()
    await userEvent.upload(screen.getByLabelText('Importar desde un archivo'), file(contents))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })

  it('exports, and says what was exported, in Spanish', async () => {
    await setFavorite('e1', true)
    await setFavorite('e2', true)
    await addNote('e1', 'una nota')
    const url = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    panel()
    await userEvent.click(screen.getByRole('button', { name: 'Exportar favoritos, notas y progreso' }))
    expect(await screen.findByText('Se exportaron 2 favoritos, 1 nota y 0 entradas de progreso.')).toBeInTheDocument()
    expect(url).toHaveBeenCalled()
    vi.restoreAllMocks()
  })
})

describe('when saving or reading a file goes wrong for another reason', () => {
  it('says the export failed, in Spanish', async () => {
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      throw new Error('no space')
    })
    inSpanish(<BackupPanel properties={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Exportar favoritos, notas y progreso' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron exportar sus datos.')
    vi.restoreAllMocks()
  })

  it('says the file could not be imported, in Spanish, when it cannot even be read', async () => {
    inSpanish(<BackupPanel properties={[]} />)
    const unreadable = Object.assign(new File(['x'], 'copia.json', { type: 'application/json' }), {
      text: () => Promise.reject(new Error('read error')),
    })
    await userEvent.upload(screen.getByLabelText('Importar desde un archivo'), unreadable)
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo importar ese archivo.')
  })
})

describe('backup errors carry a code, and say the same words in English as before', () => {
  it.each([
    ['{oops', 'notJson'],
    [JSON.stringify({ hello: 1 }), 'notBackup'],
    [JSON.stringify({ app: 'chicago-affordable-housing', version: 9, favorites: [], notes: [] }), 'newerVersion'],
    [JSON.stringify({ app: 'chicago-affordable-housing', version: 1 }), 'missingLists'],
    [JSON.stringify({ app: 'chicago-affordable-housing', version: 1, favorites: [{ id: '' }], notes: [] }), 'invalidId'],
    [JSON.stringify({ app: 'chicago-affordable-housing', version: 1, favorites: [5], notes: [] }), 'invalidFavorite'],
    [JSON.stringify({ app: 'chicago-affordable-housing', version: 1, favorites: [], notes: [{ propertyId: 'a', text: 'x', postedDate: 'no' }] }), 'invalidNoteDate'],
    [JSON.stringify({ app: 'chicago-affordable-housing', version: 1, favorites: [], notes: [], tracking: 'x' }), 'invalidProgressList'],
    [JSON.stringify({ app: 'chicago-affordable-housing', version: 1, favorites: [], notes: [], tracking: [{ propertyId: 'a', status: 'nope' }] }), 'invalidProgress'],
    [JSON.stringify({ app: 'chicago-affordable-housing', version: 1, favorites: [], notes: [], tracking: [{ propertyId: 'a', status: 'called', date: '2026-02-31' }] }), 'invalidProgressDate'],
  ])('%s', (raw, code) => {
    let error: unknown
    try {
      parseBackup(raw)
    } catch (e) {
      error = e
    }
    expect(error).toBeInstanceOf(BackupError)
    expect((error as BackupError).code).toBe(code)
    expect((error as BackupError).message).toBe(en.backup.errors[code as keyof typeof en.backup.errors])
    expect(es.backup.errors[code as keyof typeof es.backup.errors]).not.toBe(en.backup.errors[code as keyof typeof en.backup.errors])
  })
})

describe('the printed list and the spreadsheet in Spanish', () => {
  const p = { ...a, propertyType: 'Senior', units: 1, phone: '', managementCompany: 'Casa SA' }

  it('prints Spanish labels, the type name, the singular unit, no phone, the manager, and dates in Spanish', () => {
    inSpanish(
      <PrintableList
        properties={[p]}
        tracking={new Map([[p.id, { propertyId: p.id, status: 'waitlist', date: '2026-11-29', updatedAt: 1 }]])}
        notes={[{ id: 1, propertyId: p.id, text: 'Llamé hoy', postedDate: new Date(2026, 10, 30).getTime() }]}
        includeNotes
        now={new Date(2026, 11, 7)}
      />,
    )
    const text = document.querySelector('.print-only')?.textContent ?? ''
    expect(text).toContain('Mis lugares guardados')
    expect(text).toContain('Impreso el 7 de diciembre de 2026.')
    expect(text).toContain('Para personas mayores · 1 unidad ·')
    expect(text).toContain('Teléfono: no indicado · Administrado por Casa SA')
    expect(text).toContain('Mi progreso: En lista de espera (29 nov 2026)')
    expect(text).toContain('30 nov 2026: Llamé hoy')
    expect(text).toContain('no indica si un lugar tiene vacantes, así que llame para confirmar')
  })

  it('the CSV has Spanish headings and type names, and stays English by default', () => {
    const spanish = propertiesToCsv([p], es).split('\r\n')
    expect(spanish[0]).toBe('Nombre,Dirección,Código postal,Área comunitaria,Tipo de propiedad,Unidades,Teléfono,Empresa administradora,Latitud,Longitud')
    expect(spanish[1]).toContain('Para personas mayores')
    const english = propertiesToCsv([p]).split('\r\n')
    expect(english[0]).toBe('Name,Address,ZIP,Community area,Property type,Units,Phone,Management company,Latitude,Longitude')
    expect(english[1]).toContain(',Senior,')
    expect(propertiesToCsv([p], en)).toBe(propertiesToCsv([p]))
  })
})
