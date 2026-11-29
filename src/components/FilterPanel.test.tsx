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
    expect(screen.getByText('5 of 10 properties')).toBeInTheDocument()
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
})
