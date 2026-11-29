import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useNavigationType } from 'react-router-dom'

// Held in memory for the session only, so it is gone on reload and never stored.
const positions = new Map<string, number>()

/** How many animation frames to keep trying while the list finishes laying out. */
const RESTORE_FRAMES = 12

interface Options {
  /** The page itself scrolls (the list is not inside its own scrolling box), as on phones. */
  scrollsWithPage?: boolean
  /** Height of sticky controls above the list, so a list "at the top" sits just below them. */
  stickyOffset?: () => number
}

/**
 * Remembers how far a long list was scrolled, so pressing Back from a property returns to the same place instead of
 * the top. A different `key` (new search, filter or sort) is a different list, so it starts at the top.
 * `ready` is true once the list is on screen.
 */
export function useScrollMemory(
  ref: RefObject<HTMLElement | null>,
  key: string,
  ready: boolean,
  { scrollsWithPage = false, stickyOffset }: Options = {},
) {
  const navigationType = useNavigationType()
  const restored = useRef(false)
  const firstKey = useRef(true)
  const offset = useRef(stickyOffset)
  useEffect(() => {
    offset.current = stickyOffset
  })
  // A box and the page scroll different things, so they are remembered separately.
  const fullKey = `${scrollsWithPage ? 'page' : 'box'}|${key}`

  const read = (el: HTMLElement) => (scrollsWithPage ? window.scrollY : el.scrollTop)
  const write = (el: HTMLElement, top: number) => {
    if (scrollsWithPage) window.scrollTo(0, top)
    else el.scrollTop = top
  }
  /** A list hidden for a moment (for example while the Map view is showing) reports a meaningless 0. */
  const isHidden = (el: HTMLElement) => (scrollsWithPage ? !el.isConnected : el.clientHeight === 0 && el.scrollTop === 0)

  // Back/Forward: put the list where it was. A normal click on a link starts at the top.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !ready || restored.current) return
    restored.current = true
    if (navigationType !== 'POP') return
    const target = positions.get(fullKey) ?? 0
    if (target === 0) return
    write(el, target)
    // The page may not be tall enough yet (still laying out), and a position set before that is silently clamped.
    // Keep nudging it for a few frames until it sticks.
    let frames = 0
    let raf = 0
    const settle = () => {
      if (Math.abs(read(el) - target) > 1 && frames++ < RESTORE_FRAMES) {
        write(el, target)
        raf = requestAnimationFrame(settle)
      }
    }
    raf = requestAnimationFrame(settle)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ready, fullKey, navigationType])

  // Read the real position at the moment the list goes away (or its key changes), while it is still attached.
  // Scroll events alone are not enough: one may not have been delivered yet when the person taps a property.
  useLayoutEffect(() => {
    const el = ref.current
    return () => {
      if (el && el.isConnected && !isHidden(el)) positions.set(fullKey, read(el))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ready, fullKey])

  // Remember the position as the person scrolls.
  useEffect(() => {
    const el = ref.current
    if (!el || !ready) return
    const target: HTMLElement | Window = scrollsWithPage ? window : el
    const onScroll = () => {
      if (!isHidden(el)) positions.set(fullKey, read(el))
    }
    target.addEventListener('scroll', onScroll, { passive: true })
    return () => target.removeEventListener('scroll', onScroll)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ready, fullKey])

  // A new search, filter or sort changes what the list holds, so show it from its top.
  useEffect(() => {
    if (firstKey.current) {
      firstKey.current = false
      return
    }
    const el = ref.current
    if (el) {
      if (scrollsWithPage) {
        // Only scroll up if the person is below the start of the list; if they are above it (using the filters), stay.
        const listTop = Math.max(0, el.getBoundingClientRect().top + window.scrollY - (offset.current?.() ?? 0))
        if (window.scrollY > listTop) window.scrollTo(0, listTop)
      } else {
        el.scrollTop = 0
      }
    }
    positions.set(fullKey, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, fullKey])
}
