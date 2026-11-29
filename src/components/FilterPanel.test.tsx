import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FilterPanel } from './FilterPanel'

const base = { types: ['ARO', 'Senior'], communities: ['Loop', 'Avondale'], count: 5, total: 10 }

describe('FilterPanel', () => {
  it('toggles a property type', async () => {
    const onChange = vi.fn()
    render(<FilterPanel {...base} filters={{ types: [], communities: [] }} onChange={onChange} />)
    await userEvent.click(screen.getByLabelText('Senior'))
    expect(onChange).toHaveBeenCalledWith({ types: ['Senior'], communities: [] })
  })

  it('resets all filters and shows the count', async () => {
    const onChange = vi.fn()
    render(<FilterPanel {...base} filters={{ types: ['ARO'], communities: ['Loop'] }} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onChange).toHaveBeenLastCalledWith({ types: [], communities: [] })
    expect(screen.getByText('5 of 10 properties')).toBeInTheDocument()
  })
})
