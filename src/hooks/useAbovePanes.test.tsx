import { act, render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAbovePanes } from './useAbovePanes'

let observed: Element[] = []
let fire: () => void = () => {}
const disconnect = vi.fn()
const originalRO = globalThis.ResizeObserver

beforeEach(() => {
  observed = []
  disconnect.mockClear()
  globalThis.ResizeObserver = class {
    constructor(cb: () => void) {
      fire = cb
    }
    observe(el: Element) {
      observed.push(el)
    }
    unobserve() {}
    disconnect = disconnect
  } as unknown as typeof ResizeObserver
})
afterEach(() => {
  globalThis.ResizeObserver = originalRO
})

function Layout({ enabled, top }: { enabled: boolean; top: { value: number } }) {
  const box = useRef<HTMLDivElement>(null)
  const panes = useRef<HTMLDivElement | null>(null)
  useAbovePanes(box, panes, enabled)
  return (
    <div ref={box} data-testid="box">
      <div
        ref={(el) => {
          panes.current = el
          if (el) el.getBoundingClientRect = () => ({ top: top.value }) as DOMRect
        }}
      />
    </div>
  )
}

const above = (el: HTMLElement) => el.style.getPropertyValue('--above-panes')

describe('useAbovePanes watches what is above the panes', () => {
  it('observes earlier siblings, so closing the glossary re-measures even when the body stays a window tall', () => {
    const above = document.createElement('div')
    document.body.prepend(above)
    try {
      render(<Layout enabled top={{ value: 240 }} />)
      expect(observed).toContain(above)
    } finally {
      above.remove()
    }
  })
})

describe('useAbovePanes and the footer', () => {
  it('measures the page footer so the panes leave room for it', () => {
    const footer = document.createElement('footer')
    footer.setAttribute('data-page-footer', '')
    footer.getBoundingClientRect = () => ({ height: 52.6 }) as DOMRect
    document.body.append(footer)
    try {
      const { getByTestId } = render(<Layout enabled top={{ value: 240 }} />)
      expect(getByTestId('box').style.getPropertyValue('--below-panes')).toBe('53px')
      expect(observed).toContain(footer)
    } finally {
      footer.remove()
    }
  })
})

describe('useAbovePanes', () => {
  it('sets the space above the panes as measured, rounded to whole pixels', () => {
    const { getByTestId } = render(<Layout enabled top={{ value: 240.4 }} />)
    expect(above(getByTestId('box'))).toBe('240px')
  })

  it('adds the page scroll so the measurement is from the top of the page', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'scrollY') as PropertyDescriptor
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 30 })
    try {
      const { getByTestId } = render(<Layout enabled top={{ value: 210 }} />)
      expect(above(getByTestId('box'))).toBe('240px')
    } finally {
      Object.defineProperty(window, 'scrollY', original)
    }
  })

  it('measures again when the page changes size (wrapping chips, an open glossary, a narrower window)', () => {
    const top = { value: 240 }
    const { getByTestId } = render(<Layout enabled top={top} />)
    top.value = 312
    act(() => fire())
    expect(above(getByTestId('box'))).toBe('312px')
  })

  it('measures again when the window is resized', () => {
    const top = { value: 240 }
    const { getByTestId } = render(<Layout enabled top={top} />)
    top.value = 180
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    expect(above(getByTestId('box'))).toBe('180px')
  })

  it('watches the page body', () => {
    render(<Layout enabled top={{ value: 240 }} />)
    expect(observed).toContain(document.body)
  })

  it('does nothing, and clears any earlier value, when switched off (phones)', () => {
    const top = { value: 240 }
    const { getByTestId, rerender } = render(<Layout enabled top={top} />)
    expect(above(getByTestId('box'))).toBe('240px')
    rerender(<Layout enabled={false} top={top} />)
    expect(above(getByTestId('box'))).toBe('')
  })

  it('stops watching when it goes away', () => {
    const { unmount } = render(<Layout enabled top={{ value: 240 }} />)
    unmount()
    expect(disconnect).toHaveBeenCalled()
    const setProperty = vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty')
    window.dispatchEvent(new Event('resize'))
    expect(setProperty).not.toHaveBeenCalled()
    setProperty.mockRestore()
  })
})
