import { useFavorites } from '../hooks/useFavorites'

export function FavoriteButton({ id, name }: { id: string; name: string }) {
  const { ids, toggle } = useFavorites()
  const on = ids.has(id)
  return (
    <button
      type="button"
      className={`fav-btn${on ? ' on' : ''}`}
      aria-pressed={on}
      aria-label={`${on ? 'Remove' : 'Add'} ${name} ${on ? 'from' : 'to'} favorites`}
      onClick={() => toggle(id)}
    >
      {on ? '★' : '☆'}
    </button>
  )
}
