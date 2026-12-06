import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useMatch, useNavigate } from 'react-router-dom'
import type { OpenedFrom } from '../components/PropertyLink'
import { detailsCloseTarget } from '../data/navigation'
import { takeOpener } from './propertyOpener'

/**
 * The property whose details are open (from the address, `/property/<id>`), and how to close them. When they close,
 * focus goes back to the link that opened them (or that property's row if the link is gone), without moving the page.
 */
export function useDetails() {
  const openId = useMatch('/property/:id')?.params.id
  const navigate = useNavigate()
  const location = useLocation()

  const closeDetails = useCallback(() => {
    const target = detailsCloseTarget((location.state as OpenedFrom | null)?.origin, location.search)
    if (target === 'back') navigate(-1)
    else navigate(target, { replace: true })
  }, [location.state, location.search, navigate])

  const wasOpen = useRef<string | undefined>(undefined)
  useEffect(() => {
    const previous = wasOpen.current
    wasOpen.current = openId
    if (previous !== undefined && openId === undefined) {
      const row = document.querySelector<HTMLElement>(`[data-property-id="${previous}"] .property-link`)
      ;(takeOpener(previous) ?? row)?.focus({ preventScroll: true })
    }
  }, [openId])

  return { openId, closeDetails }
}
