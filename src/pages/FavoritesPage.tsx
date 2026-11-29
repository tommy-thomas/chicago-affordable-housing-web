import { BackupPanel } from '../components/BackupPanel'
import { PropertyList } from '../components/PropertyList'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFavorites } from '../hooks/useFavorites'
import { useProperties } from '../hooks/useProperties'

export function FavoritesPage() {
  const { data, isPending, error } = useProperties()
  const { ids } = useFavorites()
  useDocumentTitle('Favorites')
  if (isPending) return <p className="status" role="status">Loading locations…</p>
  if (error) return <p className="status" role="alert">Could not load housing data: {error.message}</p>
  const favorites = (data ?? []).filter((p) => ids.has(p.id))
  return (
    <div className="page">
      <h1>Location Favorites</h1>
      {favorites.length === 0 ? <p className="empty">No favorites yet. Tap the star on a property to save it.</p> : <PropertyList properties={favorites} />}
      <BackupPanel properties={data ?? []} />
    </div>
  )
}
