import { useEffect, useSyncExternalStore } from 'react'

/**
 * Browsers may clear a site's saved data when the computer runs low on space, unless the site has been granted
 * "persistent" storage. The person's favorites, notes and progress live only in the browser, so the app asks for that
 * protection the first time they save something. The browser decides (Chrome and Safari by how the site is used,
 * Firefox by asking the person), and the answer is shown on the Favorites page.
 */
export type Persistence = 'unknown' | 'kept' | 'at-risk' | 'unsupported'

let state: Persistence = 'unknown'
let asked = false
const listeners = new Set<() => void>()

function set(next: Persistence) {
  if (next === state) return
  state = next
  listeners.forEach((l) => l())
}

/** Ask the browser to keep this site's data. Asks at most once a visit. Never throws. */
export async function requestPersistence(): Promise<void> {
  try {
    const storage = typeof navigator === 'undefined' ? undefined : navigator.storage
    if (!storage?.persist || !storage.persisted) {
      set('unsupported')
      return
    }
    if (await storage.persisted()) {
      set('kept')
      return
    }
    if (asked) return
    asked = true
    set((await storage.persist()) ? 'kept' : 'at-risk')
  } catch {
    // A browser that refuses or errors just leaves things as they were.
  }
}

/** Find out the current answer without asking for anything. */
export async function checkPersistence(): Promise<void> {
  try {
    const storage = typeof navigator === 'undefined' ? undefined : navigator.storage
    if (!storage?.persisted) {
      set('unsupported')
      return
    }
    set((await storage.persisted()) ? 'kept' : 'at-risk')
  } catch {
    // leave as is
  }
}

/** For tests: forget everything. */
export function resetPersistence() {
  asked = false
  state = 'unknown'
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Whether the browser has agreed to keep the saved data. Checks once when first shown. */
export function usePersistence(): Persistence {
  useEffect(() => {
    void checkPersistence()
  }, [])
  return useSyncExternalStore(subscribe, () => state)
}
