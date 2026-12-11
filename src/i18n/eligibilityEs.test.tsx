import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FilterPanel } from '../components/FilterPanel'
import { HowToApply } from '../components/HowToApply'
import { PropertyPanel } from '../components/PropertyPanel'
import { TypeGlossary } from '../components/TypeGlossary'
import { TYPES_WITH_INFO } from '../data/propertyTypes'
import { InfoPage } from '../pages/InfoPage'
import { axeViolations } from '../test/axe'
import type { Property } from '../types'
import { en } from './en'
import { es } from './es'
import { LanguageProvider } from './LanguageProvider'
import { LANGUAGE_KEY } from './languages'

vi.mock('../components/PropertyMap', () => ({
  PropertyMap: ({ label }: { label?: string }) => <div role="region" aria-label={label} />,
}))

const alpha = {
  id: 'a', name: 'Alpha Court', address: '1 Main St', zip: '60601', phone: '773-281-0701', managementCompany: 'Acme Mgmt',
  units: 12, propertyType: 'Senior', communityArea: 'Loop', lat: 41.9, lng: -87.6,
} as Property

function inSpanish(ui: React.ReactElement) {
  localStorage.setItem(LANGUAGE_KEY, 'es')
  return render(
    <LanguageProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </LanguageProvider>,
  )
}

afterEach(() => {
  localStorage.clear()
  document.documentElement.lang = ''
})

const noop = () => {}

describe('eligibility wording in Spanish', () => {
  it('the Information page is in Spanish, with working links', () => {
    inSpanish(<InfoPage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Información' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Tipos de propiedad explicados' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Cómo presentar su solicitud' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Agréguelo a su pantalla de inicio' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Comentarios' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Portal de Datos de Chicago' })).toHaveAttribute('href', expect.stringContaining('data.cityofchicago.org'))
    expect(screen.getAllByRole('link', { name: 'ilhousingsearch.org' }).length).toBe(2)
    expect(screen.getByRole('link', { name: '(877) 428-8844' })).toHaveAttribute('href', 'tel:+18774288844')
    expect(screen.getByRole('link', { name: /Cuéntenos en GitHub/ })).toHaveAttribute('target', '_blank')
    expect(screen.getByText(/Datos del mapa © colaboradores de OpenStreetMap/)).toBeInTheDocument()
    expect(screen.queryByText(/Information|How to apply|Feedback|Property types/)).not.toBeInTheDocument()
  })

  it('the Information page gives the helpline number in the data paragraph, in both languages', () => {
    const { unmount } = inSpanish(<InfoPage />)
    expect(document.body.textContent).toContain('llame al (877) 428-8844 o visite ilhousingsearch.org.')
    unmount()
    localStorage.clear()
    render(
      <MemoryRouter>
        <InfoPage />
      </MemoryRouter>,
    )
    expect(document.body.textContent).toContain('call (877) 428-8844 or visit ilhousingsearch.org.')
  })

  it('the glossary names every type in Spanish and explains it in Spanish', () => {
    inSpanish(<TypeGlossary types={TYPES_WITH_INFO} defaultOpen />)
    const region = screen.getByRole('region', { name: 'Descripciones de los tipos de propiedad' })
    for (const type of TYPES_WITH_INFO) {
      const name = es.types[type as keyof typeof es.types]
      expect(within(region).getByText(name, { selector: 'dt' }), type).toBeInTheDocument()
      const info = es.eligibility.types[type as keyof typeof es.eligibility.types]
      expect(within(region).getByText(info.summary, { exact: false })).toBeInTheDocument()
      expect(info.summary).not.toBe(en.eligibility.types[type as keyof typeof en.eligibility.types].summary)
    }
  })

  it('the unknown-type fallback is Spanish too', () => {
    inSpanish(<PropertyPanel properties={[{ ...alpha, propertyType: 'Something New' }]} id="a" phone={false} onClose={noop} />)
    expect(screen.getByText(es.eligibility.fallback.summary)).toBeInTheDocument()
  })

  it('the "About" box on a property names the type in Spanish, and How to apply is Spanish', () => {
    inSpanish(<PropertyPanel properties={[alpha]} id="a" phone={false} onClose={noop} />)
    expect(screen.getByRole('heading', { level: 3, name: 'Acerca de este tipo: Para personas mayores' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Acerca de la vivienda de tipo Para personas mayores' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Cómo presentar su solicitud' })).toBeInTheDocument()
    expect(screen.getByText(es.eligibility.types.Senior.whoFor)).toBeInTheDocument()
  })

  it('How to apply lists the three steps and the helpline in Spanish', () => {
    inSpanish(<HowToApply />)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText(/visite/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '(877) 428-8844' })).toBeInTheDocument()
    expect(screen.getByText(es.eligibility.howToApply.note)).toBeInTheDocument()
  })

  it('the Housing-for note is Spanish', () => {
    inSpanish(<FilterPanel filters={{ audiences: [], types: [], communities: [], query: '' }} types={['ARO']} communities={[]} count={1} total={1} onChange={noop} />)
    expect(screen.getByText(es.eligibility.audienceNote)).toBeInTheDocument()
  })

  it('English screens never carry the notice', () => {
    render(
      <MemoryRouter>
        <InfoPage />
        <PropertyPanel properties={[alpha]} id="a" phone={false} onClose={noop} />
      </MemoryRouter>,
    )
    expect(screen.queryByText(es.eligibility.notice)).not.toBeInTheDocument()
    expect(screen.queryByText(en.eligibility.notice)).not.toBeInTheDocument()
  })
})

describe('the "not yet reviewed" notice (REVIEWED is false)', () => {
  it('shows once on the Information page (in the property types), once in the "About" box, once by the Housing-for note and in its explanation', () => {
    const { unmount } = inSpanish(<InfoPage />)
    expect(screen.getAllByText(es.eligibility.notice)).toHaveLength(1)
    unmount()
    const panel = inSpanish(<PropertyPanel properties={[alpha]} id="a" phone={false} onClose={noop} />)
    const callout = screen.getByRole('region', { name: /Acerca de la vivienda/ })
    expect(within(callout).getByText(es.eligibility.notice)).toBeInTheDocument()
    expect(screen.getAllByText(es.eligibility.notice)).toHaveLength(1)
    panel.unmount()
    inSpanish(<FilterPanel filters={{ audiences: [], types: [], communities: [], query: '' }} types={['ARO']} communities={[]} count={1} total={1} onChange={noop} />)
    // One by the note, and one inside the property-types explanation that opens on request.
    const notices = screen.getAllByText(es.eligibility.notice)
    expect(notices).toHaveLength(2)
    expect(notices.filter((n) => n.closest('details'))).toHaveLength(1)
    expect(screen.getByText(es.eligibility.audienceNote).parentElement).toContainElement(notices.find((n) => !n.closest('details'))!)
  })

  it('says to confirm with the property', () => {
    expect(es.eligibility.notice).toMatch(/revisada por una persona/)
    expect(es.eligibility.notice).toMatch(/con la propiedad/)
  })
})

describe('accessibility of the Spanish eligibility screens', () => {
  it('has no axe violations on the Information page, the About box or the filters', async () => {
    const info = inSpanish(<InfoPage />)
    expect(await axeViolations(info.container, { region: false })).toEqual([])
    info.unmount()
    const panel = inSpanish(<PropertyPanel properties={[alpha]} id="a" phone={false} onClose={noop} />)
    expect(await axeViolations(panel.container)).toEqual([])
    panel.unmount()
    const filters = inSpanish(<FilterPanel filters={{ audiences: [], types: [], communities: [], query: '' }} types={['ARO', 'Senior']} communities={['Loop']} count={1} total={1} onChange={noop} />)
    expect(await axeViolations(filters.container)).toEqual([])
  })
})
