import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EmptyResults } from './EmptyResults'

const base = { nothingMatches: false, canReset: true, onReset: () => {}, areaActive: false, onShowAll: () => {} }

describe('EmptyResults', () => {
  it('says nothing matches and offers Reset when there is something to reset', async () => {
    const onReset = vi.fn()
    render(<EmptyResults {...base} nothingMatches onReset={onReset} />)
    expect(screen.getByText('No properties match your search and filters.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reset search and filters' }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })
  it('does not offer a Reset that would do nothing', () => {
    render(<EmptyResults {...base} nothingMatches canReset={false} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('says the map area is empty, and offers Show all, when other places do match', async () => {
    const onShowAll = vi.fn()
    render(<EmptyResults {...base} areaActive onShowAll={onShowAll} />)
    expect(screen.getByText('No properties in this map area.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show all properties' }))
    expect(onShowAll).toHaveBeenCalledTimes(1)
  })
  it('puts "nothing matches" ahead of the area message', () => {
    render(<EmptyResults {...base} nothingMatches areaActive />)
    expect(screen.getByText(/No properties match/)).toBeInTheDocument()
    expect(screen.queryByText(/map area/)).toBeNull()
  })
  it('falls back to a plain message', () => {
    render(<EmptyResults {...base} />)
    expect(screen.getByText('No results')).toBeInTheDocument()
  })
})

describe('EmptyResults and screen readers', () => {
  it('is not a second live region: the count speaks the reason, so the words are not read twice', () => {
    const { container } = render(<EmptyResults {...base} nothingMatches />)
    expect(container.querySelector('[role="status"]')).toBeNull()
    expect(container.querySelector('[aria-live]')).toBeNull()
  })
})
