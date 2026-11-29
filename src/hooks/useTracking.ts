import { useContext } from 'react'
import { TrackingContext } from './trackingContext'

export function useTracking() {
  return useContext(TrackingContext)
}
