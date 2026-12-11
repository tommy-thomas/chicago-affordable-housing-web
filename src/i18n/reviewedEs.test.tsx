import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { InfoPage } from '../pages/InfoPage'
import { PropertyPanel } from '../components/PropertyPanel'
import { es } from './es'
import { LanguageProvider } from './LanguageProvider'
import { LANGUAGE_KEY } from './languages'
import { needsReviewNotice } from './review'
import type { Property } from '../types'

// Pretend a fluent person has reviewed the Spanish: the notice must go away everywhere.
vi.mock('./es', async (importOriginal) => ({ ...(await importOriginal<typeof import('./es')>()), REVIEWED: true }))
vi.mock('../components/PropertyMap', () => ({ PropertyMap: () => <div /> }))

const alpha = {
  id: 'a', name: 'Alpha Court', address: '1 Main St', zip: '60601', phone: '773-281-0701', managementCompany: 'Acme Mgmt',
  units: 12, propertyType: 'Senior', communityArea: 'Loop', lat: 41.9, lng: -87.6,
} as Property

afterEach(() => {
  localStorage.clear()
  document.documentElement.lang = ''
})

describe('once the Spanish has been reviewed (REVIEWED is true)', () => {
  it('no screen shows the notice, though the Spanish text is still shown', () => {
    localStorage.setItem(LANGUAGE_KEY, 'es')
    render(
      <LanguageProvider>
        <MemoryRouter>
          <InfoPage />
          <PropertyPanel properties={[alpha]} id="a" phone={false} onClose={() => {}} />
        </MemoryRouter>
      </LanguageProvider>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Información' })).toBeInTheDocument()
    expect(screen.queryByText(es.eligibility.notice)).not.toBeInTheDocument()
  })

  it('needsReviewNotice is false in both languages', () => {
    expect(needsReviewNotice('es')).toBe(false)
    expect(needsReviewNotice('en')).toBe(false)
  })
})
