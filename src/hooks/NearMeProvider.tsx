import type { ReactNode } from 'react'
import { NearMeContext, useNearMeState } from './useNearMe'

/** Holds the user's position for the session, in memory only. It is never stored or sent anywhere. */
export function NearMeProvider({ children }: { children: ReactNode }) {
  const value = useNearMeState()
  return <NearMeContext.Provider value={value}>{children}</NearMeContext.Provider>
}
