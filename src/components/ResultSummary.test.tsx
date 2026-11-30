import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ResultSummary } from './ResultSummary'

const base = { count: 34, total: 598, canReset: true, onReset: vi.fn() }

describe('ResultSummary', () => {
  it('says how many of all the properties are showing, in one status message', () => {
    render(<ResultSummary {...base} />)
    expect(screen.getByRole('status').textContent).toBe('34 of 598 properties')
  })

  it('still reads out "properties" when the visible text is shortened', () => {
    render(<ResultSummary {...base} compact />)
    expect(screen.getByRole('status').textContent).toBe('34 of 598 properties')
    const hidden = screen.getByText('properties')
    expect(hidden).toHaveClass('sr-only')
  })

  it('shows the whole phrase when not compact', () => {
    render(<ResultSummary {...base} />)
    expect(screen.getByText('properties')).not.toHaveClass('sr-only')
  })

  it('resets when the button is pressed', async () => {
    const onReset = vi.fn()
    render(<ResultSummary {...base} onReset={onReset} />)
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('disables Reset when there is nothing to reset', async () => {
    const onReset = vi.fn()
    render(<ResultSummary {...base} canReset={false} onReset={onReset} />)
    const button = screen.getByRole('button', { name: 'Reset' })
    expect(button).toBeDisabled()
    await userEvent.click(button)
    expect(onReset).not.toHaveBeenCalled()
  })

  it('puts the count first by default and Reset first when asked, so the tab order follows the layout', () => {
    const { container, rerender } = render(<ResultSummary {...base} />)
    const order = () => Array.from(container.querySelectorAll('.result-summary > *')).map((e) => e.tagName)
    expect(order()).toEqual(['SPAN', 'BUTTON'])
    rerender(<ResultSummary {...base} resetFirst />)
    expect(order()).toEqual(['BUTTON', 'SPAN'])
  })
})

describe('ResultSummary with nothing to show', () => {
  it('says why along with the count, since the count is what is spoken when a search changes', () => {
    render(<ResultSummary {...base} count={0} compact emptyMessage="No properties match your search and filters." />)
    expect(screen.getByRole('status').textContent).toBe('0 of 598 properties. No properties match your search and filters.')
  })
  it('adds nothing when there are results', () => {
    render(<ResultSummary {...base} />)
    expect(screen.getByRole('status').textContent).toBe('34 of 598 properties')
  })
})
