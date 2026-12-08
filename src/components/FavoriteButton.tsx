import { announce } from '../data/announce'
import { useFavorites } from '../hooks/useFavorites'
import { useT } from '../i18n/useLanguage'

// Material "star" outline path; filled via the fill attribute when favorited.
const STAR_PATH = 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'

export function FavoriteButton({ id, name }: { id: string; name: string }) {
  const t = useT()
  const { ids, toggle } = useFavorites()
  const on = ids.has(id)
  return (
    <button
      type="button"
      className={`fav-btn${on ? ' on' : ''}`}
      aria-label={on ? t.favorite.remove(name) : t.favorite.add(name)}
      onClick={() => {
        toggle(id)
        // The name changes, but the focused button is not reliably re-read, so say what happened.
        announce(on ? t.favorite.removed(name) : t.favorite.added(name))
      }}
    >
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
        <path
          d={STAR_PATH}
          fill={on ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}
