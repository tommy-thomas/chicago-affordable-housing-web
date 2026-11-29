import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AreaControl } from './AreaControl'

const props = { canSearch: false, active: false, count: 34, onSearch: vi.fn(), onClear: vi.fn() }

describe('AreaControl', () => {
  it('shows nothing until the map moves', () => {
    const { container } = render(<AreaControl {...props} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('offers to search the area once the map has moved', async () => {
    const onSearch = vi.fn()
    render(<AreaControl {...props} canSearch onSearch={onSearch} />)
    await userEvent.click(screen.getByRole('button', { name: 'Search this area' }))
    expect(onSearch).toHaveBeenCalledTimes(1)
  })

  it('shows the count and a way back to everything while the area is active', async () => {
    const onClear = vi.fn()
    render(<AreaControl {...props} active onClear={onClear} />)
    expect(screen.getByText('34 in this area')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it('prefers the search offer when the map moved again after an area was applied', () => {
    render(<AreaControl {...props} canSearch active />)
    expect(screen.getByRole('button', { name: 'Search this area' })).toBeInTheDocument()
    expect(screen.queryByText('34 in this area')).not.toBeInTheDocument()
  })
})
