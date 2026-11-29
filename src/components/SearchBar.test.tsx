import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchBar } from './SearchBar'

const base = { query: '', nearMeStatus: 'idle' as const, nearMeError: null }

function setup(over: Partial<React.ComponentProps<typeof SearchBar>> = {}) {
  const props = { ...base, onQuery: vi.fn(), onNearMe: vi.fn(), onClearNearMe: vi.fn(), ...over }
  render(<SearchBar {...props} />)
  return props
}

describe('SearchBar', () => {
  it('has a labeled search box inside a search landmark', () => {
    setup()
    expect(screen.getByRole('search')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search by name, address or zip code' })).toBeInTheDocument()
  })

  it('reports what is typed', async () => {
    const props = setup()
    await userEvent.type(screen.getByRole('searchbox'), 'ab')
    expect(props.onQuery).toHaveBeenCalledTimes(2)
    expect(props.onQuery).toHaveBeenLastCalledWith('b')
  })

  it('asks for location when "Near me" is pressed', async () => {
    const props = setup()
    const button = screen.getByRole('button', { name: 'Near me' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button)
    expect(props.onNearMe).toHaveBeenCalledTimes(1)
  })

  it('is disabled while locating', () => {
    setup({ nearMeStatus: 'locating' })
    expect(screen.getByRole('button', { name: 'Locating…' })).toBeDisabled()
  })

  it('shows the active state with a privacy note, and turns off on a second press', async () => {
    const props = setup({ nearMeStatus: 'ready' })
    const button = screen.getByRole('button', { name: 'Near me ✓' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('stays on this device and is never saved or sent')
    await userEvent.click(button)
    expect(props.onClearNearMe).toHaveBeenCalledTimes(1)
    expect(props.onNearMe).not.toHaveBeenCalled()
  })

  it('announces a location error', () => {
    setup({ nearMeStatus: 'error', nearMeError: 'Location access was blocked.' })
    expect(screen.getByRole('alert')).toHaveTextContent('Location access was blocked.')
  })

  it('is the top variant by default', () => {
    const { container } = render(<SearchBar {...base} onQuery={vi.fn()} onNearMe={vi.fn()} onClearNearMe={vi.fn()} />)
    expect(container.querySelector('.search')).not.toHaveClass('search-list')
  })

  it('has a list variant that puts anything passed in after the Near me button, inside the search area', () => {
    const { container } = render(
      <SearchBar {...base} variant="list" onQuery={vi.fn()} onNearMe={vi.fn()} onClearNearMe={vi.fn()}>
        <button type="button">Reset</button>
      </SearchBar>,
    )
    expect(container.querySelector('.search')).toHaveClass('search-list')
    const order = Array.from(container.querySelectorAll('input, button')).map((e) => e.textContent || e.tagName)
    expect(order).toEqual(['INPUT', 'Near me', 'Reset'])
    expect(screen.getByRole('search')).toContainElement(screen.getByRole('button', { name: 'Reset' }))
  })
})
