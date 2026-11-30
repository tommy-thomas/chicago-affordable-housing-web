import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { listFavoriteIds, setFavorite } from '../data/db'
import { onSavedDataChanged } from '../data/savedData'
import { FavoritesContext } from './favoritesContext'

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<Set<string>>(new Set())

  // Merge, don't replace: a star tapped while this read was in flight must not be overwritten by the
  // older stored list. Favorites are only ever added by the code paths that call this (initial load, import).
  const reload = useCallback(
    () =>
      listFavoriteIds()
        .then((list) => setIds((prev) => new Set([...list, ...prev])))
        .catch(() => {}),
    [],
  )

  useEffect(() => {
    void reload()
    // Places the City renamed were moved to their new ids; pick those up.
    return onSavedDataChanged(() => void reload())
  }, [reload])

  const toggle = useCallback((id: string) => {
    setIds((prev) => {
      const next = new Set(prev)
      const on = !next.has(id)
      if (on) next.add(id)
      else next.delete(id)
      void setFavorite(id, on).catch(() => {})
      return next
    })
  }, [])

  const value = useMemo(() => ({ ids, toggle, reload }), [ids, toggle, reload])
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}
