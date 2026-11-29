import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ShowMore } from './ShowMore'

describe('ShowMore', () => {
  it('says how many are showing and offers the next batch with how many are left', async () => {
    const onMore = vi.fn()
    render(<ShowMore shown={100} total={598} onMore={onMore} />)
    expect(screen.getByRole('status')).toHaveTextContent('Showing 100 of 598 properties')
    await userEvent.click(screen.getByRole('button', { name: 'Show 100 more (498 left)' }))
    expect(onMore).toHaveBeenCalledTimes(1)
  })
  it('offers only what is left on the last batch, then no button at all', () => {
    const { rerender } = render(<ShowMore shown={500} total={598} onMore={() => {}} />)
    expect(screen.getByRole('button', { name: 'Show 98 more (98 left)' })).toBeInTheDocument()
    rerender(<ShowMore shown={598} total={598} onMore={() => {}} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('Showing 598 of 598 properties')
  })
  it('is not there for a short list', () => {
    render(<ShowMore shown={40} total={40} onMore={() => {}} />)
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
