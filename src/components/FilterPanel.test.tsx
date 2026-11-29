import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FilterPanel } from './FilterPanel'

const base = { types: ['ARO', 'Senior'], communities: ['Loop', 'Avondale'], count: 5, total: 10 }
const none = { types: [], communities: [], query: '' }

describe('FilterPanel', () => {
  it('toggles a property type', async () => {
    const onChange = vi.fn()
    render(<FilterPanel {...base} filters={none} onChange={onChange} />)
    await userEvent.click(screen.getByLabelText('Senior'))
    expect(onChange).toHaveBeenCalledWith({ types: ['Senior'], communities: [], query: '' })
  })

  it('resets all filters and shows the count', async () => {
    const onChange = vi.fn()
    render(<FilterPanel {...base} filters={{ types: ['ARO'], communities: ['Loop'], query: '' }} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onChange).toHaveBeenLastCalledWith({ types: [], communities: [], query: '' })
    // The community box has its own (empty) status message for screen readers, so pick out the count.
    expect(screen.getAllByRole('status').map((e) => e.textContent).filter((t) => /of \d+ properties/.test(t ?? ''))).toEqual(['5 of 10 properties'])
  })

  it('has a collapsible Filters button that controls the filter body', async () => {
    render(<FilterPanel {...base} filters={none} onChange={() => {}} />)
    const button = screen.getByRole('button', { name: /^Filters/ })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    const body = document.getElementById(button.getAttribute('aria-controls') as string)
    expect(body).toContainElement(screen.getByLabelText('Senior'))

    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows how many filters are active on the button', () => {
    render(<FilterPanel {...base} filters={{ types: ['ARO', 'Senior'], communities: ['Loop'], query: '' }} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /^Filters \(3\)/ })).toBeInTheDocument()
  })

  it('shows plain "Filters" when nothing is selected', () => {
    render(<FilterPanel {...base} filters={none} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /^Filters/ })).not.toHaveTextContent('(')
  })

  it('leaves out the bar (Filters button, count and Reset) when told to, keeping the filters themselves', () => {
    render(<FilterPanel {...base} filters={{ types: ['ARO'], communities: [], query: '' }} onChange={() => {}} showBar={false} />)
    expect(screen.queryByRole('button', { name: /^Filters/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('status').some((e) => /of \d+ properties/.test(e.textContent ?? ''))).toBe(false)
    expect(screen.getByRole('combobox', { name: 'Community' })).toBeInTheDocument()
    expect(screen.getByLabelText('Senior')).toBeInTheDocument()
  })

  it('shows the bar by default, so phones still get it', () => {
    render(<FilterPanel {...base} filters={none} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /^Filters/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument()
  })
})
