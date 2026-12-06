import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { useBatches } from './useBatches'

const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `r${i}` }))
const many = rows(250)

describe('useBatches', () => {
  it('starts with 100 rows and adds 100 each time, up to the end', () => {
    const { result } = renderHook(() => useBatches('list', many, undefined))
    expect(result.current.visible).toBe(100)
    act(() => result.current.showMore())
    expect(result.current.visible).toBe(200)
    act(() => result.current.showMore())
    expect(result.current.visible).toBe(250)
  })

  it('shows a short list in full', () => {
    const { result } = renderHook(() => useBatches('list', rows(40), undefined))
    expect(result.current.visible).toBe(40)
  })

  it('keeps the revealed rows while it is the same list', () => {
    const { result, rerender } = renderHook(({ k }) => useBatches(k, many, undefined), { initialProps: { k: 'list' } })
    act(() => result.current.showMore())
    rerender({ k: 'list' })
    expect(result.current.visible).toBe(200)
  })

  it('starts again from the first 100 when the list changes (a new search, filter, sort, area or view)', () => {
    const { result, rerender } = renderHook(({ k }) => useBatches(k, many, undefined), { initialProps: { k: 'list' } })
    act(() => result.current.showMore())
    expect(result.current.visible).toBe(200)
    rerender({ k: 'a different list' })
    expect(result.current.visible).toBe(100)
    // And coming back to the first one does not bring the old rows back.
    rerender({ k: 'list' })
    expect(result.current.visible).toBe(100)
  })

  it('always includes the open property, rounding up to a whole batch', () => {
    expect(renderHook(() => useBatches('list', many, 'r150')).result.current.visible).toBe(200)
    expect(renderHook(() => useBatches('list', many, 'r99')).result.current.visible).toBe(100)
    expect(renderHook(() => useBatches('list', many, 'r249')).result.current.visible).toBe(250)
  })

  it('ignores an open property that is not in the list', () => {
    expect(renderHook(() => useBatches('list', many, 'nope')).result.current.visible).toBe(100)
  })
})

describe('useBatches and focus', () => {
  function List({ openId }: { openId?: string }) {
    const { visible, showMore } = useBatches('list', many, openId)
    return (
      <>
        <ul>
          {many.slice(0, visible).map((r) => (
            <li key={r.id} data-property-id={r.id}>
              <a href={`#${r.id}`}>{r.id}</a>
            </li>
          ))}
        </ul>
        <button type="button" onClick={showMore}>
          more
        </button>
      </>
    )
  }

  it('moves focus to the first new row after "Show more"', async () => {
    render(<List />)
    await userEvent.click(screen.getByRole('button', { name: 'more' }))
    expect(screen.getByRole('link', { name: 'r100' })).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'more' }))
    expect(screen.getByRole('link', { name: 'r200' })).toHaveFocus()
  })

  it('does not steal focus at any other time', () => {
    render(<List />)
    expect(document.body).toHaveFocus()
  })

  it('does not pull focus back to an old row when more rows appear for another reason (a property is opened far down)', async () => {
    const { rerender } = render(<List />)
    const more = screen.getByRole('button', { name: 'more' })
    await userEvent.click(more)
    expect(screen.getByRole('link', { name: 'r100' })).toHaveFocus()
    act(() => more.focus())
    expect(more).toHaveFocus()
    // Opening a property near the end shows more rows without "Show more" being pressed.
    rerender(<List openId="r240" />)
    expect(screen.getByRole('link', { name: 'r249' })).toBeInTheDocument()
    expect(more).toHaveFocus()
  })
})
