import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Announcer } from './Announcer'
import { resetAnnouncement } from '../data/announce'
import { FavoritesProvider } from '../hooks/FavoritesProvider'
import { FavoriteButton } from './FavoriteButton'

afterEach(() => act(() => resetAnnouncement()))

describe('FavoriteButton', () => {
  it('updates its accessible name, and has no separate pressed state that would repeat it', async () => {
    render(
      <FavoritesProvider>
        <FavoriteButton id="p1" name="Hairpin Lofts" />
      </FavoritesProvider>,
    )
    const button = screen.getByRole('button', { name: 'Add Hairpin Lofts to favorites' })
    expect(button).not.toHaveAttribute('aria-pressed')
    expect(button.querySelector('path')).toHaveAttribute('fill', 'none')

    await userEvent.click(button)
    const on = screen.getByRole('button', { name: 'Remove Hairpin Lofts from favorites' })
    expect(on).not.toHaveAttribute('aria-pressed')
    expect(on.querySelector('path')).toHaveAttribute('fill', 'currentColor')
  })

  it('says out loud what happened, because the focused button is not reliably re-read', async () => {
    render(
      <FavoritesProvider>
        <FavoriteButton id="p2" name="Hairpin Lofts" />
        <Announcer />
      </FavoritesProvider>,
    )
    const spoken = () => document.querySelector('[data-announcer]')?.textContent
    await userEvent.click(screen.getByRole('button', { name: 'Add Hairpin Lofts to favorites' }))
    await waitFor(() => expect(spoken()).toBe('Added Hairpin Lofts to favorites.'))
    await userEvent.click(screen.getByRole('button', { name: 'Remove Hairpin Lofts from favorites' }))
    await waitFor(() => expect(spoken()).toBe('Removed Hairpin Lofts from favorites.'))
  })
})
