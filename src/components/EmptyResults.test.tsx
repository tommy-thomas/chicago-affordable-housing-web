import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EmptyResults } from './EmptyResults'

const base = { nothingMatches: false, canReset: true, onReset: () => {}, areaActive: false, onShowAll: () => {} }

describe('EmptyResults', () => {
  it('says nothing matches and offers Reset when there is something to reset', async () => {
    const onReset = vi.fn()
    render(<EmptyResults {...base} nothingMatches onReset={onReset} />)
    expect(screen.getByRole('status')).toHaveTextContent('No properties match your search and filters.')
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
    expect(screen.getByRole('status')).toHaveTextContent('No properties in this map area.')
    await userEvent.click(screen.getByRole('button', { name: 'Show all properties' }))
    expect(onShowAll).toHaveBeenCalledTimes(1)
  })
  it('puts "nothing matches" ahead of the area message', () => {
    render(<EmptyResults {...base} nothingMatches areaActive />)
    expect(screen.getByRole('status')).toHaveTextContent('No properties match')
  })
  it('falls back to a plain message', () => {
    render(<EmptyResults {...base} />)
    expect(screen.getByText('No results')).toBeInTheDocument()
  })
})
