import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PropertyPanel } from './PropertyPanel'
import type { Property } from '../types'

vi.mock('./PropertyMap', () => ({
  PropertyMap: ({ label }: { label?: string }) => <div role="region" aria-label={label} />,
}))

const alpha = {
  id: 'a', name: 'Alpha Court', address: '1 Main St', zip: '60601', phone: '773-281-0701, ext. 1014', managementCompany: 'Acme Mgmt',
  units: 12, propertyType: 'Senior', communityArea: 'Loop', lat: 41.9, lng: -87.6,
} as Property
const beta = { ...alpha, id: 'b', name: 'Beta Flats', propertyType: 'ARO' } as Property

function setup(over: Partial<React.ComponentProps<typeof PropertyPanel>> = {}) {
  const onClose = vi.fn()
  const props = { properties: [alpha, beta], id: 'a', phone: false, onClose, ...over }
  const view = render(
    <MemoryRouter>
      <input aria-label="elsewhere" />
      <PropertyPanel {...props} />
    </MemoryRouter>,
  )
  return { ...view, onClose, props }
}

describe('PropertyPanel', () => {
  it('shows the property in a named region with its details', () => {
    setup()
    const panel = screen.getByRole('region', { name: 'Alpha Court' })
    expect(within(panel).getByRole('heading', { level: 2, name: 'Alpha Court' })).toBeInTheDocument()
    expect(within(panel).getByText(/1 Main St, Chicago, IL 60601/)).toBeInTheDocument()
    expect(within(panel).getByText('Acme Mgmt')).toBeInTheDocument()
    expect(within(panel).getByText('12')).toBeInTheDocument()
  })

  it('shows a tappable phone number, with the extension as text', () => {
    setup()
    expect(screen.getByRole('link', { name: '(773) 281-0701' })).toHaveAttribute('href', 'tel:+17732810701')
    expect(screen.getByText(/ext\. 1014/)).toBeInTheDocument()
  })

  it('explains the property type and how to apply, under headings one level below the panel title', () => {
    setup()
    expect(screen.getByRole('heading', { level: 3, name: 'About Senior' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'How to apply' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Notes' })).toBeInTheDocument()
  })

  it('has a favorite button and a map of its own', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Add Alpha Court to favorites' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Map showing the location of Alpha Court' })).toBeInTheDocument()
  })

  it('moves focus to its heading when it opens, and again when it switches property', () => {
    const view = setup()
    expect(screen.getByRole('heading', { name: 'Alpha Court' })).toHaveFocus()
    view.rerender(
      <MemoryRouter>
        <PropertyPanel properties={[alpha, beta]} id="b" phone={false} onClose={view.onClose} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Beta Flats' })).toHaveFocus()
  })

  it('closes from its Close button', async () => {
    const { onClose } = setup()
    await userEvent.click(screen.getByRole('button', { name: /Close/ }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes on Escape while focus is inside it', async () => {
    const { onClose } = setup()
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('ignores Escape meant for something else on the page', async () => {
    const { onClose } = setup()
    screen.getByLabelText('elsewhere').focus()
    await userEvent.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('ignores an Escape that something else already handled', async () => {
    const { onClose } = setup()
    const stop = (e: KeyboardEvent) => e.preventDefault()
    screen.getByRole('heading', { name: 'Alpha Court' }).addEventListener('keydown', stop)
    await userEvent.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('stops listening for Escape once it is gone', async () => {
    const { onClose, unmount } = setup()
    unmount()
    await userEvent.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('is a plain labeled region on a computer', () => {
    setup()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('is a modal dialog on a phone', () => {
    setup({ phone: true })
    const dialog = screen.getByRole('dialog', { name: 'Alpha Court' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
  })

  it('says so, and still lets the person close it, when the property is not in the list', async () => {
    const { onClose } = setup({ id: 'missing' })
    expect(screen.getByRole('heading', { level: 2, name: 'Property not found' })).toBeInTheDocument()
    expect(screen.getByText(/could not find that property/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /favorites/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Close/ }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
