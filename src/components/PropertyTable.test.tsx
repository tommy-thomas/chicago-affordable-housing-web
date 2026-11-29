import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PropertyTable } from './PropertyTable'
import type { Property } from '../types'

const a = { id: 'a', name: 'Alpha Court', address: '1 Main St', zip: '60601', phone: '773-281-0701', managementCompany: 'Acme', units: 12, propertyType: 'Senior', communityArea: 'Loop' } as Property
const b = { ...a, id: 'b', name: 'Beta Flats', managementCompany: '' } as Property

const show = (over: Partial<React.ComponentProps<typeof PropertyTable>> = {}) => {
  const onSort = vi.fn()
  render(
    <MemoryRouter>
      <PropertyTable properties={[a, b]} sort={{ column: 'name', dir: 'asc' }} onSort={onSort} {...over} />
    </MemoryRouter>,
  )
  return { onSort }
}

describe('PropertyTable', () => {
  it('is a real table with named column and row headers, and a caption for screen readers', () => {
    show()
    expect(screen.getByRole('table', { name: /affordable rental properties/i })).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent?.replace(/[▲▼]/g, '').trim())).toEqual([
      'Name', 'Address', 'Community area', 'Type', 'Units', 'Phone', 'Management company',
    ])
    expect(screen.getByRole('rowheader', { name: 'Alpha Court' })).toBeInTheDocument()
  })

  it('says which column is sorted, and which way', () => {
    show({ sort: { column: 'units', dir: 'desc' } })
    expect(screen.getByRole('columnheader', { name: /Units/ })).toHaveAttribute('aria-sort', 'descending')
    expect(screen.getByRole('columnheader', { name: /^Name/ })).not.toHaveAttribute('aria-sort')
  })

  it('sorts when a heading is pressed', async () => {
    const { onSort } = show()
    await userEvent.click(screen.getByRole('button', { name: /Community area/ }))
    expect(onSort).toHaveBeenCalledWith({ column: 'community', dir: 'asc' })
    await userEvent.click(screen.getByRole('button', { name: /^Name/ }))
    expect(onSort).toHaveBeenLastCalledWith({ column: 'name', dir: 'desc' })
  })

  it('opens a property from its name, shows a tappable phone, and a dash for no manager', () => {
    show()
    expect(screen.getByRole('link', { name: 'Alpha Court' })).toHaveAttribute('href', '/property/a')
    expect(screen.getAllByRole('link', { name: '(773) 281-0701' })[0]).toHaveAttribute('href', 'tel:+17732810701')
    expect(within(screen.getByRole('rowheader', { name: 'Beta Flats' }).closest('tr') as HTMLElement).getByText('—')).toBeInTheDocument()
  })

  it('adds a distance column only when the person\'s location is known', () => {
    show({ distances: new Map([['a', 0.4]]) })
    expect(screen.getByRole('columnheader', { name: /Distance/ })).toBeInTheDocument()
    expect(screen.getByText('0.4 mi')).toBeInTheDocument()
  })
})
