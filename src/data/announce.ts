import { useSyncExternalStore } from 'react'

// Short spoken updates for screen reader users, for changes that otherwise make no sound: a star that was pressed, a
// table that was re-sorted. The text goes into one polite live region (see Announcer) that stays on the page.
let message = ''
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

/** Say something politely. Saying the same thing twice in a row is still spoken twice. */
export function announce(text: string) {
  // Clearing first, then setting on the next tick, makes the region change even when the words are the same.
  message = ''
  emit()
  setTimeout(() => {
    message = text
    emit()
  }, 50)
}

/** For tests: forget the current message. */
export function resetAnnouncement() {
  message = ''
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useAnnouncement(): string {
  return useSyncExternalStore(subscribe, () => message)
}
