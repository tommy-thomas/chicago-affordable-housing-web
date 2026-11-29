import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FavoriteButton } from '../components/FavoriteButton'
import { listFavoriteIds } from '../data/db'
import { FavoritesProvider } from './FavoritesProvider'
import { useFavorites } from './useFavorites'

vi.mock('../data/db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../data/db')>()),
  listFavoriteIds: vi.fn(),
}))

function ShowIds() {
  const { ids } = useFavorites()
  return <output data-testid="ids">{[...ids].sort().join(',')}</output>
}

describe('FavoritesProvider', () => {
  it('keeps a star tapped before the initial load finishes, and still shows stored favorites', async () => {
    let finishLoad!: (ids: string[]) => void
    vi.mocked(listFavoriteIds).mockReturnValue(new Promise<string[]>((resolve) => (finishLoad = resolve)))

    render(
      <FavoritesProvider>
        <FavoriteButton id="b" name="Place B" />
        <ShowIds />
      </FavoritesProvider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Add Place B to favorites' }))
    expect(screen.getByTestId('ids')).toHaveTextContent('b')

    // The stored list finishes loading afterwards and does not include "b".
    finishLoad(['a'])
    await waitFor(() => expect(screen.getByTestId('ids')).toHaveTextContent('a,b'))
    expect(screen.getByRole('button', { name: 'Remove Place B from favorites' })).toHaveAttribute('aria-pressed', 'true')
  })
})
