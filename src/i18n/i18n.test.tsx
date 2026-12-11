import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { resetAnnouncement } from '../data/announce'
import { CATEGORIES } from '../data/api'
import { AUDIENCES } from '../data/audiences'
import { SORT_KEYS } from '../data/sort'
import { STATUSES } from '../data/tracking'
import { en } from './en'
import { es } from './es'
import { LanguageProvider } from './LanguageProvider'
import { LANGUAGE_KEY, initialLanguage, isLanguage, localeOf, pickLanguage } from './languages'
import { audienceName, statusName, typeName } from './names'

function languagesAre(list: string[]) {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(list)
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.lang = ''
  resetAnnouncement()
})

describe('pickLanguage', () => {
  it('uses a saved choice before anything else', () => {
    expect(pickLanguage('es', ['en-US'])).toBe('es')
    expect(pickLanguage('en', ['es-MX'])).toBe('en')
  })
  it('follows the browser\'s first language: Spanish for es and es-XX, English otherwise', () => {
    expect(pickLanguage(null, ['es'])).toBe('es')
    expect(pickLanguage(null, ['es-MX', 'en'])).toBe('es')
    expect(pickLanguage(null, ['ES-us'])).toBe('es')
    expect(pickLanguage(null, ['en-US', 'es'])).toBe('en')
    expect(pickLanguage(null, ['fr'])).toBe('en')
    expect(pickLanguage(null, [])).toBe('en')
  })
  it('does not mistake other languages that start with "es" for Spanish', () => {
    expect(pickLanguage(null, ['est'])).toBe('en')
    expect(pickLanguage(null, ['esperanto'])).toBe('en')
  })
  it('ignores a saved value that is not one of our languages', () => {
    expect(pickLanguage('klingon', ['es'])).toBe('es')
    expect(isLanguage('es')).toBe(true)
    expect(isLanguage('fr')).toBe(false)
    expect(isLanguage(null)).toBe(false)
  })
  it('formats for the right place', () => {
    expect(localeOf('en')).toBe('en-US')
    expect(localeOf('es')).toBe('es-US')
  })
})

describe('initialLanguage', () => {
  it('reads the browser language and the saved choice', () => {
    languagesAre(['es-MX'])
    expect(initialLanguage()).toBe('es')
    localStorage.setItem(LANGUAGE_KEY, 'en')
    expect(initialLanguage()).toBe('en')
  })
  it('still opens when storage is blocked', () => {
    languagesAre(['es'])
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(initialLanguage()).toBe('es')
  })
})

// Every message exists in both languages (the compiler checks the shape; this checks the contents).
function walk(a: unknown, b: unknown, path: string, seen: string[]) {
  expect(typeof b, path).toBe(typeof a)
  if (typeof a === 'string') {
    expect((b as string).trim(), path).not.toBe('')
    seen.push(b as string)
  } else if (typeof a === 'function') {
    // Messages that take values: both must say the value they are given.
    const sample = ['SAMPLE-1', 'SAMPLE-2', 'SAMPLE-3']
    const call = (f: unknown) => (f as (...args: unknown[]) => unknown)(...sample.slice(0, (f as (...args: unknown[]) => unknown).length))
    const english = call(a)
    const spanish = call(b)
    expect(typeof spanish, path).toBe('string')
    for (const needle of sample.slice(0, (a as (...args: unknown[]) => unknown).length)) {
      if ((english as string).includes(needle)) expect(spanish as string, `${path} drops ${needle}`).toContain(needle)
    }
    seen.push(spanish as string)
  } else if (a && typeof a === 'object') {
    expect(Object.keys(b as object).sort(), path).toEqual(Object.keys(a).sort())
    for (const k of Object.keys(a)) walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`, seen)
  }
}

describe('messages', () => {
  const spanish: string[] = []
  it('Spanish has every English message, none empty, and messages that take values use them', () => {
    walk(en, es, 'messages', spanish)
    expect(spanish.length).toBeGreaterThan(10)
  })
  it('Spanish never calls the website an "app", "aplicación" or "herramienta", or a bare "sitio" (except opening "como una aplicación")', () => {
    walk(en, es, 'messages', spanish)
    for (const text of spanish) {
      const words = text.replace('para que se abra como una aplicación', '')
      expect(words).not.toMatch(/\b(app|aplicaci[oó]n|herramienta)\b/i)
      expect(words).not.toMatch(/\bsitio\b(?! web)/i)
    }
  })
})

function shell(path = '/nowhere') {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </LanguageProvider>,
  )
}

describe('the language switch', () => {
  beforeEach(() => languagesAre(['en-US']))

  it('opens in English and offers Español, marked as Spanish for screen readers', () => {
    shell()
    expect(document.documentElement.lang).toBe('en')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Español' })
    expect(button).toHaveAttribute('lang', 'es')
  })

  it('switches the header, page, footer and page title to Spanish, and back', async () => {
    shell()
    await userEvent.click(screen.getByRole('button', { name: 'Español' }))
    expect(document.documentElement.lang).toBe('es')
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explorar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Favoritos' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByRole('link', { name: 'Acerca de estos datos' })).toBeInTheDocument()
    expect(footer).toHaveTextContent('Sin afiliación con la Ciudad de Chicago')
    expect(footer).not.toHaveTextContent('Not affiliated')
    await waitFor(() => expect(document.title).toBe('Página no encontrada | Chicago Housing Finder'))
    const back = screen.getByRole('button', { name: 'English' })
    expect(back).toHaveAttribute('lang', 'en')
    await userEvent.click(back)
    expect(document.documentElement.lang).toBe('en')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('says out loud that the language changed, in the new language', async () => {
    shell()
    await userEvent.click(screen.getByRole('button', { name: 'Español' }))
    await waitFor(() => expect(screen.getByText('Idioma cambiado a español.')).toBeInTheDocument())
  })

  it('remembers the choice for the next visit', async () => {
    const first = shell()
    await userEvent.click(screen.getByRole('button', { name: 'Español' }))
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('es')
    first.unmount()
    shell()
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('es')
  })

  it('opens in Spanish for a Spanish browser, and the choice of English then sticks', async () => {
    languagesAre(['es-MX', 'en'])
    const first = shell()
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'English' }))
    first.unmount()
    shell()
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('still works when the browser will not save the choice', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    shell()
    await userEvent.click(screen.getByRole('button', { name: 'Español' }))
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
  })

  it('shows the City data date in the chosen language', async () => {
    const { saveDataDate } = await import('../data/dataDate')
    saveDataDate('Mon, 02 Jun 2025 23:08:38 GMT')
    shell()
    expect(screen.getByRole('contentinfo')).toHaveTextContent('City data last updated June 2, 2025.')
    await userEvent.click(screen.getByRole('button', { name: 'Español' }))
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Datos de la Ciudad actualizados el 2 de junio de 2025.')
    const { resetDataDate } = await import('../data/dataDate')
    resetDataDate()
  })
})

describe('names for what the City and the website define', () => {
  it.each([
    ['English', en],
    ['Spanish', es],
  ])('%s names every property type, status, group and sort', (_name, t) => {
    for (const type of [...CATEGORIES, 'Other']) expect((t.types as Record<string, string>)[type], type).toBeTruthy()
    for (const { id } of STATUSES) expect((t.status as Record<string, string>)[id], id).toBeTruthy()
    for (const { id } of AUDIENCES) expect((t.audiences as Record<string, string>)[id], id).toBeTruthy()
    for (const key of SORT_KEYS) expect(t.sort[key], key).toBeTruthy()
  })

  it('shows a type, status or group the website does not know as it is (types come from the City), or as Interested', () => {
    expect(typeName(es, 'Something New')).toBe('Something New')
    expect(audienceName(es, 'nobody')).toBe('nobody')
    expect(statusName(es, 'bogus')).toBe('Me interesa')
    expect(statusName(en, 'bogus')).toBe('Interested')
  })

  it('no two filter chips in one group share a name in Spanish', () => {
    const audiences = AUDIENCES.map((a) => audienceName(es, a.id))
    const types = CATEGORIES.map((c) => typeName(es, c))
    expect(new Set(audiences).size).toBe(audiences.length)
    expect(new Set(types).size).toBe(types.length)
    // A group and a type may repeat a word (Veterans), but the seniors pair must be told apart.
    expect(audienceName(es, 'seniors')).not.toBe(typeName(es, 'Senior'))
  })
})
