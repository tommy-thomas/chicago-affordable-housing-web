import { useAnnouncement } from '../data/announce'

/** The one hidden live region that speaks the short updates from `announce()`. It is always on the page. */
export function Announcer() {
  const message = useAnnouncement()
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-announcer>
      {message}
    </div>
  )
}
