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

  if (isPending) return <p className="status" role="status">Loading locations…</p>
  if (error) return <p className="status" role="alert">Could not load housing data: {error.message}</p>
  return (
    <div className="page">
      <div className="favorites-screen">
        <h1>Location Favorites</h1>
        {favorites.length === 0 ? (
          <p className="empty">No favorites yet. Tap the star on a property to save it.</p>
        ) : (
          <>
            <div className="favorites-controls">
              <label htmlFor={statusId}>Show</label>
              <select id={statusId} value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="all">All saved places ({favorites.length})</option>
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {statusName(t, s.id)} ({counts.get(s.id) ?? 0})
                  </option>
                ))}
              </select>
              <label htmlFor={sortId}>Sort by</label>
              <select id={sortId} value={sort} onChange={(e) => setSort(e.target.value as FavoritesSort)}>
                <option value="name">Name (A–Z)</option>
                <option value="updated">Recently updated</option>
              </select>
            </div>
            <p className="muted" role="status">
              {shown.length} of {favorites.length} saved {favorites.length === 1 ? 'place' : 'places'}
            </p>
            {shown.length === 0 ? <p className="empty">No saved places have that status.</p> : <PropertyList properties={shown} tracking={byId} />}
            <section className="print-controls" aria-labelledby="print-heading">
              <h2 id="print-heading">Print or save as PDF</h2>
              <p className="muted">Prints the places shown above, with your progress, to take to a caseworker.</p>
              <div className="check">
                <input id={notesId} type="checkbox" checked={includeNotes} onChange={(e) => setIncludeNotes(e.target.checked)} />
                <label htmlFor={notesId}>Include my notes</label>
              </div>
              <button type="button" onClick={() => window.print()} disabled={shown.length === 0}>
                Print my list
              </button>
            </section>
          </>
        )}
        {orphans.length > 0 && (
          <section className="orphans" aria-labelledby="orphans-heading">
            <h2 id="orphans-heading">Saved places that are no longer in the City's list</h2>
            <p>
              The City's list no longer has {orphans.length === 1 ? 'a place' : `${orphans.length} places`} you saved, under the same name or
              address. {orphans.length === 1 ? 'It' : 'They'} may have been renamed or removed. Your notes and progress are kept and are
              included in backups.
            </p>
            <ul>
              {orphans.map((o) => (
                <li key={o.propertyId}>{o.name ? `${o.name}${o.address ? `, ${o.address}` : ''}` : 'A saved place (details not available)'}</li>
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
