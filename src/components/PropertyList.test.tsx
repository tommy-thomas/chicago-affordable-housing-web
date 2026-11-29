import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PropertyList } from './PropertyList'
import type { Property } from '../types'

const p = { id: 'a', name: 'Alpha Court', address: '1 Main St', propertyType: 'Senior', units: 12, communityArea: 'Loop' } as Property

const renderList = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('PropertyList', () => {
  it('says there are no results for an empty list', () => {
    renderList(<PropertyList properties={[]} />)
    expect(screen.getByText('No results')).toBeInTheDocument()
  })

  it('does not show a distance unless one is provided', () => {
    renderList(<PropertyList properties={[p]} />)
    expect(screen.queryByText(/mi\b/)).not.toBeInTheDocument()
  })

  it('says "1 unit" for a single unit and "units" otherwise', () => {
    renderList(<PropertyList properties={[{ ...p, id: 'one', units: 1 }, { ...p, id: 'many', units: 25 }]} />)
    expect(screen.getByText(/· 1 unit ·/)).toBeInTheDocument()
    expect(screen.queryByText(/1 units/)).not.toBeInTheDocument()
    expect(screen.getByText(/· 25 units ·/)).toBeInTheDocument()
  })

  it('shows the distance from the user when provided', () => {
    renderList(<PropertyList properties={[p]} distances={new Map([['a', 0.46]])} />)
    expect(screen.getByText(/0\.5 mi/)).toBeInTheDocument()
  })
})
