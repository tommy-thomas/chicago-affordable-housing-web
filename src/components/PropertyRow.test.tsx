import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { setHovered } from '../hooks/hoveredProperty'
import { PropertyList } from './PropertyList'
import type { Property } from '../types'

const a = { id: 'a', name: 'Alpha Court', address: '1 Main St', propertyType: 'Senior', units: 12, communityArea: 'Loop', phone: '' } as Property
const b = { ...a, id: 'b', name: 'Beta Flats' } as Property

const show = (selectedId?: string) =>
  render(
    <MemoryRouter>
      <PropertyList properties={[a, b]} selectedId={selectedId} />
    </MemoryRouter>,
  )
const row = (id: string) => document.querySelector(`[data-property-id="${id}"]`) as HTMLElement

afterEach(() => act(() => setHovered(null)))

describe('rows light up with their pins', () => {
  it('highlights only the row that is pointed at, and clears when the pointer leaves', async () => {
    show()
    await userEvent.hover(row('a'))
    expect(row('a')).toHaveClass('is-hovered')
    expect(row('b')).not.toHaveClass('is-hovered')
    await userEvent.unhover(row('a'))
    expect(row('a')).not.toHaveClass('is-hovered')
  })

  it('highlights a row when its pin is pointed at on the map', () => {
    show()
    act(() => setHovered('b'))
    expect(row('b')).toHaveClass('is-hovered')
    expect(row('a')).not.toHaveClass('is-hovered')
  })

  it('highlights a row for keyboard focus too', async () => {
    show()
    await userEvent.tab()
    expect(row('a')).toHaveClass('is-hovered')
  })

  it('marks the row whose details are open', () => {
    show('b')
    expect(row('b')).toHaveClass('is-selected')
    expect(row('a')).not.toHaveClass('is-selected')
    expect(screen.getByText('Beta Flats')).toBeInTheDocument()
  })
})
