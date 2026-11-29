import { createContext } from 'react'

export interface FavoritesValue {
  ids: Set<string>
  toggle: (id: string) => void
  reload: () => Promise<void>
}

export const FavoritesContext = createContext<FavoritesValue>({ ids: new Set(), toggle: () => {}, reload: async () => {} })
