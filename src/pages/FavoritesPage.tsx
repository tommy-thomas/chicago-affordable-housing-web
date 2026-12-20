import { useEffect, useId, useMemo, useState } from 'react'
import { BackupPanel } from '../components/BackupPanel'
import { PrintableList } from '../components/PrintableList'
import { PropertyList } from '../components/PropertyList'
import { listAllNotes } from '../data/db'
import { arrangeFavorites, countByStatus, type FavoritesSort } from '../data/favoritesView'
import { useOrphans } from '../data/savedData'
import { STATUSES } from '../data/tracking'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFavorites } from '../hooks/useFavorites'
import { useProperties } from '../hooks/useProperties'
import { useTracking } from '../hooks/useTracking'
import { statusName } from '../i18n/names'
import { useT } from '../i18n/useLanguage'
import type { Note } from '../types'

export function FavoritesPage() {
  const t = useT()
  const { data, isPending, error } = useProperties()
  const { ids } = useFavorites()
  const { byId } = useTracking()
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState<FavoritesSort>('name')
  const [includeNotes, setIncludeNotes] = useState(true)
  const [notes, setNotes] = useState<Note[]>([])
  const orphans = useOrphans()
  const statusId = useId()
  const sortId = useId()
  const notesId = useId()
  useDocumentTitle(t.titles.favorites)

  // Notes are only needed for the printout.
  useEffect(() => {
    void listAllNotes().then(setNotes).catch(() => {})
  }, [])

  const favorites = useMemo(() => (data ?? []).filter((p) => ids.has(p.id)), [data, ids])
  const counts = useMemo(() => countByStatus(favorites, byId), [favorites, byId])
  const shown = useMemo(() => arrangeFavorites(favorites, byId, status, sort), [favorites, byId, status, sort])

  if (isPending) return <p className="status" role="status">{t.load.loading}</p>
  if (error)
    return (
      <div className="status" role="alert">
        <p>{t.load.error(error.message)}</p>
        <p>{t.load.hint}</p>
      </div>
    )
  return (
    <div className="page">
      <div className="favorites-screen">
        <h1>{t.favorites.heading}</h1>
        {favorites.length === 0 ? (
          <p className="empty">{t.favorites.empty}</p>
        ) : (
          <>
            <div className="favorites-controls">
              <label htmlFor={statusId}>{t.favorites.show}</label>
              <select id={statusId} value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="all">{t.favorites.all(favorites.length)}</option>
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t.favorites.withCount(statusName(t, s.id), counts.get(s.id) ?? 0)}
                  </option>
                ))}
              </select>
              <label htmlFor={sortId}>{t.sort.label}</label>
              <select id={sortId} value={sort} onChange={(e) => setSort(e.target.value as FavoritesSort)}>
                <option value="name">{t.sort.name}</option>
                <option value="updated">{t.favorites.recentlyUpdated}</option>
              </select>
            </div>
            <p className="muted" role="status">
              {t.favorites.summary(shown.length, favorites.length)}
            </p>
            {shown.length === 0 ? <p className="empty">{t.favorites.noneWithStatus}</p> : <PropertyList properties={shown} tracking={byId} />}
            <section className="print-controls" aria-labelledby="print-heading">
              <h2 id="print-heading">{t.favorites.printHeading}</h2>
              <p className="muted">{t.favorites.printNote}</p>
              <div className="check">
                <input id={notesId} type="checkbox" checked={includeNotes} onChange={(e) => setIncludeNotes(e.target.checked)} />
                <label htmlFor={notesId}>{t.favorites.includeNotes}</label>
              </div>
              <button type="button" onClick={() => window.print()} disabled={shown.length === 0}>
                {t.favorites.printButton}
              </button>
            </section>
          </>
        )}
        {orphans.length > 0 && (
          <section className="orphans" aria-labelledby="orphans-heading">
            <h2 id="orphans-heading">{t.favorites.orphansHeading}</h2>
            <p>{t.favorites.orphansBody(orphans.length)}</p>
            <ul>
              {orphans.map((o) => (
                <li key={o.propertyId}>{o.name ? `${o.name}${o.address ? `, ${o.address}` : ''}` : t.favorites.orphanUnknown}</li>
              ))}
            </ul>
          </section>
        )}
        <BackupPanel properties={data ?? []} />
      </div>
      <PrintableList properties={shown} tracking={byId} notes={notes} includeNotes={includeNotes} />
    </div>
  )
}
