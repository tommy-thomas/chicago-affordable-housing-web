import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { listFavoriteIds, setFavorite } from '../data/db'

interface FavoritesValue {
  ids: Set<string>
  toggle: (id: string) => void
  reload: () => Promise<void>
}

const FavoritesContext = createContext<FavoritesValue>({ ids: new Set(), toggle: () => {}, reload: async () => {} })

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

export function useFavorites() {
  return useContext(FavoritesContext)
}
