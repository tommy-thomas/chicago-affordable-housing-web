import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useNavigationType } from 'react-router-dom'

// Held in memory for the session only, so it is gone on reload and never stored.
const positions = new Map<string, number>()

/** How many animation frames to keep trying while the list finishes laying out. */
const RESTORE_FRAMES = 12

/**
 * Remembers how far a scrolling list was scrolled, so pressing Back from a property returns to the same place
 * instead of the top. A different `key` (new search, filter or sort) is a different list, so it starts at the top.
 * `ready` is true once the list is on screen.
 */
export function useScrollMemory(ref: RefObject<HTMLElement | null>, key: string, ready: boolean) {
  const navigationType = useNavigationType()
  const restored = useRef(false)
  const firstKey = useRef(true)

  // Back/Forward: put the list where it was. A normal click on a link starts at the top.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !ready || restored.current) return
    restored.current = true
    if (navigationType !== 'POP') return
    const target = positions.get(key) ?? 0
    if (target === 0) return
    el.scrollTop = target
    // The list may not be tall enough yet (still laying out, or hidden for a moment), and a scroll position set
    // before that is silently clamped. Keep nudging it for a few frames until it sticks.
    let frames = 0
    let raf = 0
    const settle = () => {
      if (Math.abs(el.scrollTop - target) > 1 && frames++ < RESTORE_FRAMES) {
        el.scrollTop = target
        raf = requestAnimationFrame(settle)
      }
    }
    raf = requestAnimationFrame(settle)
    return () => cancelAnimationFrame(raf)
  }, [ref, ready, key, navigationType])

  // Read the real position at the moment the list goes away (or its key changes), while it is still attached.
  // Scroll events alone are not enough: one may not have been delivered yet when the person taps a property.
  useLayoutEffect(() => {
    const el = ref.current
    return () => {
      if (el && el.isConnected && !(el.clientHeight === 0 && el.scrollTop === 0)) positions.set(key, el.scrollTop)
    }
  }, [ref, ready, key])

  // Remember the position as the person scrolls. Ignore the zero a hidden list reports (for example when the
  // Map view is showing), which is not a place the person scrolled to.
  useEffect(() => {
    const el = ref.current
    if (!el || !ready) return
    const onScroll = () => {
      if (el.clientHeight === 0 && el.scrollTop === 0) return
      positions.set(key, el.scrollTop)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [ref, ready, key])

  // A new search, filter or sort changes what the list holds, so show it from the top.
  useEffect(() => {
    if (firstKey.current) {
      firstKey.current = false
      return
    }
    if (ref.current) ref.current.scrollTop = 0
    positions.set(key, 0)
  }, [ref, key])
}
