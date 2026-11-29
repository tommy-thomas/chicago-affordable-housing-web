import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { takeOpener } from '../hooks/propertyOpener'
import { PropertyLink } from './PropertyLink'

function Where() {
  const { pathname, search, state } = useLocation()
  return <output data-testid="where">{`${pathname}${search} origin=${(state as { origin?: string } | null)?.origin ?? ''}`}</output>
}

const setup = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={<PropertyLink id="abc">Open</PropertyLink>} />
      </Routes>
      <Where />
    </MemoryRouter>,
  )

describe('PropertyLink', () => {
  it('links to the property and keeps the current search and filters', () => {
    setup('/?q=main&type=Senior')
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/property/abc?q=main&type=Senior')
  })

  it('records where the details were opened from, so closing can return there', async () => {
    setup('/favorites')
    await userEvent.click(screen.getByRole('link', { name: 'Open' }))
    expect(screen.getByTestId('where')).toHaveTextContent('/property/abc origin=/favorites')
  })

  it('remembers the link that was used, so focus can go back to it', async () => {
    setup('/')
    const link = screen.getByRole('link', { name: 'Open' })
    await userEvent.click(link)
    expect(takeOpener('abc')).toBe(link)
  })

  it('keeps the original origin when switching from one open property to another', async () => {
    const view = render(
      <MemoryRouter initialEntries={[{ pathname: '/property/first', state: { origin: '/favorites' } }]}>
        <Routes>
          <Route path="*" element={<PropertyLink id="second">Other</PropertyLink>} />
        </Routes>
        <Where />
      </MemoryRouter>,
    )
    await userEvent.click(view.getByRole('link', { name: 'Other' }))
    expect(screen.getByTestId('where')).toHaveTextContent('/property/second origin=/favorites')
  })
})
