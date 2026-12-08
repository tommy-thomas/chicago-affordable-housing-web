import { useId } from 'react'
import { DEFAULT_STATUS, STATUSES, todayLocal } from '../data/tracking'
import { useFavorites } from '../hooks/useFavorites'
import { useTracking } from '../hooks/useTracking'
import { statusName } from '../i18n/names'
import { useT } from '../i18n/useLanguage'

/**
 * "My progress": where the person is with this place, and when. Their own record, kept only in this browser. Moving
 * past "Interested" also saves the place to Favorites, so it shows up on the page where progress is listed.
 */
export function ProgressControl({ propertyId, name }: { propertyId: string; name: string }) {
  const t = useT()
  const { byId, setProgress } = useTracking()
  const { ids, toggle } = useFavorites()
  const statusId = useId()
  const dateId = useId()
  const current = byId.get(propertyId)
  const status = current?.status ?? DEFAULT_STATUS
  const date = current?.date ?? ''

  const changeStatus = (next: string) => {
    // The first time a real step is recorded, the date is today; the person can change it.
    const nextDate = next !== DEFAULT_STATUS && date === '' ? todayLocal() : date
    setProgress(propertyId, next, nextDate)
    if (next !== DEFAULT_STATUS && !ids.has(propertyId)) toggle(propertyId)
  }

  return (
    <section className="progress" aria-label={t.progress.region(name)}>
      <h3>{t.progress.heading}</h3>
      <div className="progress-fields">
        <label htmlFor={statusId}>{t.progress.status}</label>
        <select id={statusId} value={status} onChange={(e) => changeStatus(e.target.value)}>
          {STATUSES.map((s) => (
            <option key={s.id} value={s.id}>
              {statusName(t, s.id)}
            </option>
          ))}
        </select>
        <label htmlFor={dateId}>{t.progress.date}</label>
        <input id={dateId} type="date" value={date} onChange={(e) => setProgress(propertyId, status, e.target.value)} />
      </div>
      <p className="muted">{t.progress.note}</p>
    </section>
  )
}
