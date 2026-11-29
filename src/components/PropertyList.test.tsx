import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PropertyList } from './PropertyList'
import type { Property } from '../types'

const p = {
  id: 'a', name: 'Alpha Court', address: '1 Main St', propertyType: 'Senior', units: 12, communityArea: 'Loop', phone: '773-292-6360',
} as Property

const renderList = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('PropertyList', () => {
  it('says there are no results for an empty list', () => {
    renderList(<PropertyList properties={[]} />)
    expect(screen.getByText('No results')).toBeInTheDocument()
  })

  it('does not show a distance unless one is provided', () => {
    renderList(<PropertyList properties={[p]} />)
    expect(document.querySelector('.distance')).toBeNull()
  })

  it('says "1 unit" for a single unit and "units" otherwise, in bold', () => {
    renderList(<PropertyList properties={[{ ...p, id: 'one', units: 1 }, { ...p, id: 'many', units: 25 }]} />)
    const units = Array.from(document.querySelectorAll('.units')).map((e) => e.textContent)
    expect(units).toEqual(['1 unit', '25 units'])
    expect(document.querySelector('.units')?.tagName).toBe('STRONG')
  })

  it('shows the distance from the user when provided', () => {
    renderList(<PropertyList properties={[p]} distances={new Map([['a', 0.46]])} />)
    expect(document.querySelector('.distance')?.textContent).toBe('0.5 mi')
  })

  it('shows the property type as a badge with the neighborhood beside it', () => {
    renderList(<PropertyList properties={[p]} />)
    const row = screen.getByRole('listitem')
    expect(within(row).getByText('Senior')).toHaveClass('badge', 'badge-senior')
    expect(within(row).getByText('Loop')).toBeInTheDocument()
  })

  it('gives each row a Call button that names the property and the number', () => {
    renderList(<PropertyList properties={[p]} />)
    const call = screen.getByRole('link', { name: 'Call Alpha Court at (773) 292-6360' })
    expect(call).toHaveAttribute('href', 'tel:+17732926360')
    expect(call).toHaveTextContent('Call')
  })

  it('leaves the Call button out when there is no usable number', () => {
    renderList(<PropertyList properties={[{ ...p, phone: '' }, { ...p, id: 'b', phone: 'ask at the front desk' }]} />)
    expect(screen.queryByRole('link', { name: /^Call / })).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('keeps the Call button and the favorite button outside the link to the property page', () => {
    renderList(<PropertyList properties={[p]} />)
    const details = screen.getByRole('link', { name: /^Alpha Court/ })
    expect(details).not.toContainElement(screen.getByRole('link', { name: /^Call / }))
    expect(details).not.toContainElement(screen.getByRole('button', { name: /favorites/ }))
  })
})
