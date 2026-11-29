import { createContext } from 'react'
import type { Tracking } from '../data/tracking'

export interface TrackingValue {
  /** The person's progress with each place they have recorded one for, by property id. */
  byId: Map<string, Tracking>
  /** Record where the person is with a place. Choosing "Interested" with no date clears the record. */
  setProgress: (propertyId: string, status: string, date: string) => void
  reload: () => Promise<void>
}

export const TrackingContext = createContext<TrackingValue>({ byId: new Map(), setProgress: () => {}, reload: async () => {} })
