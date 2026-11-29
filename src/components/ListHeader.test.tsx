import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ListHeader } from './ListHeader'

const base = { count: 34, areaActive: false, sort: 'name' as const, canSortByDistance: false, onSort: vi.fn(), onShowAll: vi.fn() }

describe('ListHeader', () => {
  it('shows how many properties there are, with the right wording', () => {
    const { rerender } = render(<ListHeader {...base} count={598} />)
    expect(screen.getByRole('heading', { level: 2, name: '598 properties' })).toBeInTheDocument()
    rerender(<ListHeader {...base} count={1} />)
    expect(screen.getByRole('heading', { name: '1 property' })).toBeInTheDocument()
  })

  it('says when the list is limited to the map area and offers to show all', async () => {
    const onShowAll = vi.fn()
    render(<ListHeader {...base} areaActive onShowAll={onShowAll} />)
    expect(screen.getByRole('heading', { name: '34 in this map area' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(onShowAll).toHaveBeenCalledTimes(1)
  })

  it('has no "Show all" button when the list is not limited', () => {
    render(<ListHeader {...base} />)
    expect(screen.queryByRole('button', { name: 'Show all' })).not.toBeInTheDocument()
  })

  it('has a labeled sort menu showing the current sort', () => {
    render(<ListHeader {...base} sort="units" />)
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('units')
  })

  it('only offers "Nearest" when the location is known', () => {
    const { rerender } = render(<ListHeader {...base} />)
    expect(screen.queryByRole('option', { name: 'Nearest' })).not.toBeInTheDocument()
    rerender(<ListHeader {...base} canSortByDistance sort="nearest" />)
    expect(screen.getByRole('option', { name: 'Nearest' })).toBeInTheDocument()
  })

  it('reports the chosen sort', async () => {
    const onSort = vi.fn()
    render(<ListHeader {...base} onSort={onSort} />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'Most units')
    expect(onSort).toHaveBeenCalledWith('units')
  })

  it('shows nothing extra unless something is passed in', () => {
    const { container } = render(<ListHeader {...base} />)
    expect(container.querySelector('.list-head-extra')).toBeNull()
  })

  it('holds anything passed in under the title and sort menu, inside the pinned header', () => {
    const { container } = render(
      <ListHeader {...base}>
        <input aria-label="extra search" />
      </ListHeader>,
    )
    const head = container.querySelector('.list-head') as HTMLElement
    const extra = head.querySelector('.list-head-extra') as HTMLElement
    expect(extra).toContainElement(screen.getByLabelText('extra search'))
    // After the title and the sort menu in the page order.
    const order = Array.from(head.querySelectorAll('h2, select, input')).map((e) => e.tagName)
    expect(order).toEqual(['H2', 'SELECT', 'INPUT'])
  })
})
