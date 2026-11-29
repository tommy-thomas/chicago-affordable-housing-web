import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BackToTop } from './BackToTop'

const scrollTo = vi.fn()
let originalScrollTo: typeof window.scrollTo

function scrollPage(y: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
  act(() => {
    fireEvent.scroll(window)
  })
}

beforeEach(() => {
  originalScrollTo = window.scrollTo
  window.scrollTo = scrollTo
  scrollTo.mockClear()
  scrollPage(0)
})
afterEach(() => {
  window.scrollTo = originalScrollTo
})

describe('BackToTop', () => {
  it('is hidden near the top and appears after more than a screen of scrolling', () => {
    render(<BackToTop enabled onTop={() => {}} />)
    expect(screen.queryByRole('button', { name: /back to top/i })).toBeNull()
    scrollPage(700)
    expect(screen.queryByRole('button', { name: /back to top/i })).toBeNull()
    scrollPage(900)
    expect(screen.getByRole('button', { name: /back to top/i })).toBeInTheDocument()
    scrollPage(100)
    expect(screen.queryByRole('button', { name: /back to top/i })).toBeNull()
  })

  it('scrolls to the top and hands focus on', async () => {
    const onTop = vi.fn()
    scrollPage(2000)
    render(<BackToTop enabled onTop={onTop} />)
    await userEvent.click(screen.getByRole('button', { name: /back to top/i }))
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
    expect(onTop).toHaveBeenCalledTimes(1)
  })

  it('does not scroll smoothly for people who ask for less motion', async () => {
    const original = window.matchMedia
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia
    try {
      scrollPage(2000)
      render(<BackToTop enabled onTop={() => {}} />)
      await userEvent.click(screen.getByRole('button', { name: /back to top/i }))
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
    } finally {
      window.matchMedia = original
    }
  })

  it('shows nothing when not enabled, however far the page is scrolled', () => {
    scrollPage(5000)
    render(<BackToTop enabled={false} onTop={() => {}} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
