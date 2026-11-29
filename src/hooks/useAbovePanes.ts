import { useLayoutEffect, type RefObject } from 'react'

/**
 * Sizes the map and list to fill the rest of the window. The height of everything above them (the page header and the
 * filters) changes with the window width, wrapping chips and an open glossary, so it is measured rather than guessed.
 * Sets the CSS variables `--above-panes` and `--below-panes` (the page footer's height) on the container. Off for phones, which size themselves differently.
 */
export function useAbovePanes(
  container: RefObject<HTMLElement | null>,
  panes: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    const box = container.current
    const target = panes.current
    if (!box || !target) return
    if (!enabled) {
      box.style.removeProperty('--above-panes')
      box.style.removeProperty('--below-panes')
      return
    }
    const measure = () => {
      box.style.setProperty('--above-panes', `${Math.round(target.getBoundingClientRect().top + window.scrollY)}px`)
      const footer = document.querySelector('[data-page-footer]')
      box.style.setProperty('--below-panes', `${Math.round(footer?.getBoundingClientRect().height ?? 0)}px`)
    }
    measure()
    // The page body changes size when the header or filters do (and when the panes themselves resize, which settles
    // at once because the measured value no longer changes).
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    // The body alone is not enough: it is at least a window tall, so when something above the panes shrinks (closing
    // the glossary) the body keeps its size and nothing would be measured again. Watch everything above the panes.
    for (let node: Element | null = target; node && node !== document.body; node = node.parentElement) {
      for (let sib = node.previousElementSibling; sib; sib = sib.previousElementSibling) observer.observe(sib)
    }
    const footer = document.querySelector('[data-page-footer]')
    if (footer) observer.observe(footer)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [container, panes, enabled])
}
