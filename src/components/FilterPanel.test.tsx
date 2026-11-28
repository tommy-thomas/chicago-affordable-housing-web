import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FilterPanel } from './FilterPanel'

const base = { types: ['ARO', 'Senior'], communities: ['Loop', 'Avondale'], count: 5, total: 10 }

describe('FilterPanel', () => {
  it('toggles a property type', async () => {
    const onChange = vi.fn()
    render(<FilterPanel {...base} filters={{ types: [], community: '' }} onChange={onChange} />)
    await userEvent.click(screen.getByLabelText('Senior'))
    expect(onChange).toHaveBeenCalledWith({ types: ['Senior'], community: '' })
  })

  it('selects a community and resets', async () => {
    const onChange = vi.fn()
    render(<FilterPanel {...base} filters={{ types: ['ARO'], community: '' }} onChange={onChange} />)
    await userEvent.selectOptions(screen.getByLabelText('Community'), 'Loop')
    expect(onChange).toHaveBeenLastCalledWith({ types: ['ARO'], community: 'Loop' })
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onChange).toHaveBeenLastCalledWith({ types: [], community: '' })
    expect(screen.getByRole('status')).toHaveTextContent('5 of 10 properties')
  })
})
