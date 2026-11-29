import { formatDay, statusLabel, type Tracking } from '../data/tracking'

/** A small label for where the person is with a place, with the date when there is one. */
export function StatusBadge({ tracking }: { tracking: Tracking }) {
  const day = formatDay(tracking.date)
  return (
    <span className={`status-badge status-${tracking.status}`}>
      {statusLabel(tracking.status)}
      {day && <span className="status-date"> · {day}</span>}
    </span>
  )
}
