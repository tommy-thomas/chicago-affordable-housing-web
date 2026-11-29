import { useContext } from 'react'
import { FavoritesContext } from './favoritesContext'

export function useFavorites() {
  return useContext(FavoritesContext)
}
