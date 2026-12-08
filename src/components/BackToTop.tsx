import { useEffect, useState } from 'react'
import { useT } from '../i18n/useLanguage'

interface Props {
  /** Whether the page is the kind that needs the button (a long list flowing down the page). */
  enabled: boolean
  /** Called after scrolling to the top, so focus can be moved somewhere that still exists. */
  onTop: () => void
}

/**
 * A button, bottom right, that appears once the person has scrolled more than a screen down a long page and takes
 * them back to the top. Focus moves to the top too, because the button disappears there and would otherwise take the
 * keyboard position with it.
 */
export function BackToTop({ enabled, onTop }: Props) {
  const t = useT()
  const [far, setFar] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const update = () => setFar(window.scrollY > window.innerHeight)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      setFar(false)
    }
  }, [enabled])

  if (!enabled || !far) return null
  return (
    <button
      type="button"
      className="back-to-top"
      onClick={() => {
        const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
        onTop()
      }}
    >
      <span aria-hidden="true">↑ </span>{t.results.backToTop}
    </button>
  )
}
