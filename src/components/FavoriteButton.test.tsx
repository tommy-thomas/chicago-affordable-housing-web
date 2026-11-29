import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FavoritesProvider } from '../hooks/FavoritesProvider'
import { FavoriteButton } from './FavoriteButton'

describe('FavoriteButton', () => {
  it('toggles pressed state and updates its accessible name', async () => {
    render(
      <FavoritesProvider>
        <FavoriteButton id="p1" name="Hairpin Lofts" />
      </FavoritesProvider>,
    )
    const button = screen.getByRole('button', { name: 'Add Hairpin Lofts to favorites' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(button.querySelector('path')).toHaveAttribute('fill', 'none')

    await userEvent.click(button)
    const on = screen.getByRole('button', { name: 'Remove Hairpin Lofts from favorites' })
    expect(on).toHaveAttribute('aria-pressed', 'true')
    expect(on.querySelector('path')).toHaveAttribute('fill', 'currentColor')
  })
})
