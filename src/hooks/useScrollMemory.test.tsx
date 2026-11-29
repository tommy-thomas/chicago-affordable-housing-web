import { render } from '@testing-library/react'
import { useRef } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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


// When the page itself scrolls (phones), the list is remembered by the window's position instead of its own.
describe('useScrollMemory when the page scrolls', () => {
  let pageY = 0
  const originalScrollTo = window.scrollTo

  beforeEach(() => {
    pageY = 0
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => pageY })
    window.scrollTo = vi.fn((_x: number, y: number) => {
      pageY = y
    }) as unknown as typeof window.scrollTo
  })
  afterEach(() => {
    window.scrollTo = originalScrollTo
    delete (window as { scrollY?: number }).scrollY
  })

  function PageList({ listKey, top = 0 }: { listKey: string; top?: number }) {
    const ref = useRef<HTMLDivElement | null>(null)
    useScrollMemory(ref, listKey, true, { scrollsWithPage: true, stickyOffset: () => 56 })
    return (
      <div
        data-testid="list"
        ref={(el) => {
          ref.current = el
          // jsdom has no layout; say where the list sits relative to the current viewport.
          if (el) el.getBoundingClientRect = () => ({ top }) as DOMRect
        }}
      />
    )
  }
  const pageView = (listKey: string, top?: number) => (
    <MemoryRouter>
      <PageList listKey={listKey} top={top} />
    </MemoryRouter>
  )
  const scrollPage = (y: number) => {
    pageY = y
    window.dispatchEvent(new Event('scroll'))
  }

  it('puts the page back where it was after leaving and coming back', () => {
    const first = render(pageView('page-a'))
    scrollPage(1800)
    first.unmount()
    pageY = 0 // the next screen starts at the top
    render(pageView('page-a'))
    expect(window.scrollTo).toHaveBeenCalledWith(0, 1800)
    expect(pageY).toBe(1800)
  })

  it('saves the real page position when the list goes away, even if no scroll event was delivered', () => {
    const first = render(pageView('page-b'))
    pageY = 950 // moved without a scroll event
    first.unmount()
    pageY = 0
    render(pageView('page-b'))
    expect(window.scrollTo).toHaveBeenCalledWith(0, 950)
  })

  it('does not restore anything for a list that was never scrolled', () => {
    render(pageView('page-never-scrolled'))
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('keeps a scrolling box and a scrolling page separate', () => {
    const box = render(page('shared-key'))
    scrollTo(box.getByTestId('list'), 500)
    box.unmount()
    render(pageView('shared-key'))
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('goes back up to the start of the list, just under the sticky controls, when the key changes below it', () => {
    const view = render(pageView('before-change', -1000))
    pageY = 1500 // list starts at document position 500 (viewport top -1000 plus 1500 scrolled)
    view.rerender(pageView('after-change', -1000))
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 444) // 500 minus the 56px sticky toggle
  })

  it('stays put when the key changes and the person is still above the list (using the filters)', () => {
    const view = render(pageView('above-1', 400))
    pageY = 100 // list starts at document position 500; the person is at 100
    view.rerender(pageView('above-2', 400))
    expect(window.scrollTo).not.toHaveBeenCalled()
    expect(pageY).toBe(100)
  })
})
