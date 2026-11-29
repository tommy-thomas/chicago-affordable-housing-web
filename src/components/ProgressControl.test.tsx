import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { deleteTracking, listFavoriteIds, listTracking, setFavorite } from '../data/db'
import { todayLocal } from '../data/tracking'
import { FavoritesProvider } from '../hooks/FavoritesProvider'
import { TrackingProvider } from '../hooks/TrackingProvider'
import { ProgressControl } from './ProgressControl'

const show = () =>
  render(
    <FavoritesProvider>
      <TrackingProvider>
        <ProgressControl propertyId="p1" name="Alpha Court" />
      </TrackingProvider>
    </FavoritesProvider>,
  )

// The test database lasts for the whole file, so put this place back to a clean slate each time.
beforeEach(async () => {
  await setFavorite('p1', false)
  await deleteTracking('p1')
})

describe('ProgressControl', () => {
  it('starts at Interested with no date, and says it is saved only in this browser', () => {
    show()
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('interested')
    expect(screen.getByLabelText('Date')).toHaveValue('')
    expect(screen.getByText(/saved only in this browser/i)).toBeInTheDocument()
  })

  it('records a step with today as the date, saves it, and also saves the place to Favorites', async () => {
    show()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'applied')
    expect(screen.getByLabelText('Date')).toHaveValue(todayLocal())
    await waitFor(async () => expect(await listTracking()).toMatchObject([{ propertyId: 'p1', status: 'applied', date: todayLocal() }]))
    await waitFor(async () => expect(await listFavoriteIds()).toContain('p1'))
  })

  it('lets the person change the date without changing the status', async () => {
    show()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'called')
    const date = screen.getByLabelText('Date')
    await userEvent.clear(date)
    await userEvent.type(date, '2026-11-02')
    await waitFor(async () => expect(await listTracking()).toMatchObject([{ status: 'called', date: '2026-11-02' }]))
  })

  it('clears the record when put back to Interested with no date', async () => {
    show()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'called')
    await userEvent.clear(screen.getByLabelText('Date'))
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'interested')
    await waitFor(async () => expect(await listTracking()).toEqual([]))
  })

  it('does not save the place to Favorites for a date alone while still Interested', async () => {
    show()
    await userEvent.type(screen.getByLabelText('Date'), '2026-11-02')
    await waitFor(async () => expect(await listTracking()).toMatchObject([{ status: 'interested', date: '2026-11-02' }]))
    expect(await listFavoriteIds()).toEqual([])
  })
})
