import { render } from '@testing-library/react'
import { useRef } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { useScrollMemory } from './useScrollMemory'

function List({ listKey }: { listKey: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollMemory(ref, listKey, true)
  return <div ref={ref} data-testid="list" />
}

const page = (listKey: string) => (
  <MemoryRouter>
    <List listKey={listKey} />
  </MemoryRouter>
)

const scrollTo = (el: HTMLElement, top: number) => {
  el.scrollTop = top
  el.dispatchEvent(new Event('scroll'))
}

describe('useScrollMemory', () => {
  it('returns to the same place after leaving and coming back (Back/Forward)', () => {
    const first = render(page('search-a'))
    scrollTo(first.getByTestId('list'), 480)
    first.unmount()

    const second = render(page('search-a'))
    expect(second.getByTestId('list').scrollTop).toBe(480)
  })

  it('does not carry the position over to a different list', () => {
    const first = render(page('search-b'))
    scrollTo(first.getByTestId('list'), 900)
    first.unmount()

    const second = render(page('a-different-search'))
    expect(second.getByTestId('list').scrollTop).toBe(0)
  })

  it('goes back to the top when the key changes while the same list stays open', () => {
    const view = render(page('before'))
    const list = view.getByTestId('list')
    scrollTo(list, 300)
    expect(list.scrollTop).toBe(300)

    view.rerender(page('after'))
    // Same element, not a remount: the hook itself reset it.
    expect(view.getByTestId('list')).toBe(list)
    expect(list.scrollTop).toBe(0)
  })

  it('keeps trying until a list that is not tall enough yet accepts the saved position', async () => {
    const first = render(page('late-layout'))
    scrollTo(first.getByTestId('list'), 700)
    first.unmount()

    // Simulate a browser that clamps scrollTop to the list's height, which is 0 at first and grows a moment later.
    const limit = { max: 0 }
    Object.defineProperty(HTMLElement.prototype, 'scrollTop', {
      configurable: true,
      get(this: HTMLElement & { _st?: number }) {
        return this._st ?? 0
      },
      set(this: HTMLElement & { _st?: number }, value: number) {
        this._st = Math.min(value, limit.max)
      },
    })
    try {
      const second = render(page('late-layout'))
      expect(second.getByTestId('list').scrollTop).toBe(0) // clamped on the first attempt
      limit.max = 5000 // the list finishes laying out
      await new Promise((resolve) => setTimeout(resolve, 150))
      expect(second.getByTestId('list').scrollTop).toBe(700)
    } finally {
      delete (HTMLElement.prototype as { scrollTop?: number }).scrollTop
    }
  })

  it('saves the real position when the list goes away, even if no scroll event was delivered', () => {
    const first = render(page('no-event'))
    // Move the list without firing a scroll event, as when the person leaves before the browser delivers one.
    first.getByTestId('list').scrollTop = 620
    first.unmount()

    expect(render(page('no-event')).getByTestId('list').scrollTop).toBe(620)
  })

  it('does not record the zero a hidden list reports', () => {
    const first = render(page('hidden'))
    scrollTo(first.getByTestId('list'), 400)
    // jsdom reports clientHeight 0, like a list that is display:none; a scroll to 0 must not erase the position.
    scrollTo(first.getByTestId('list'), 0)
    first.unmount()
    expect(render(page('hidden')).getByTestId('list').scrollTop).toBe(400)
  })

  it('remembers the new key separately after the key changes', () => {
    const view = render(page('one'))
    view.rerender(page('two'))
    scrollTo(view.getByTestId('list'), 150)
    view.unmount()

    expect(render(page('two')).getByTestId('list').scrollTop).toBe(150)
  })
})
