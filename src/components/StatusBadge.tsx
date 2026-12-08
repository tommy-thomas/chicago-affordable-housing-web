import { formatDay, type Tracking } from '../data/tracking'
import { statusName } from '../i18n/names'
import { useLanguage } from '../i18n/useLanguage'

/** A small label for where the person is with a place, with the date when there is one. */
export function StatusBadge({ tracking }: { tracking: Tracking }) {
  const { language, t } = useLanguage()
  const day = formatDay(tracking.date, language)
  return (
    <span className={`status-badge status-${tracking.status}`}>
      {statusName(t, tracking.status)}
      {day && <span className="status-date"> · {day}</span>}
    </span>
  )
}
