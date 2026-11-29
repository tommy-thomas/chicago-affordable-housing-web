import { useSyncExternalStore } from 'react'

// Which property the person is pointing at, on the map or in the list. Kept outside React state on purpose: a change
// here must only re-render the one row (and the one pin) involved, not the page with its hundreds of rows and pins.
let hovered: string | null = null
const listeners = new Set<() => void>()

export function setHovered(id: string | null) {
  if (hovered === id) return
  hovered = id
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The id being pointed at, or null. Re-renders on every change; prefer `useIsHovered` for a single row. */
export function useHoveredId(): string | null {
  return useSyncExternalStore(subscribe, () => hovered)
}

/** Whether this property is the one being pointed at. Re-renders only when that answer changes. */
export function useIsHovered(id: string): boolean {
  return useSyncExternalStore(subscribe, () => hovered === id)
}
