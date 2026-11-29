import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { listFavoriteIds, listNotes } from '../data/db'
import { FavoritesProvider } from '../hooks/useFavorites'
import { BackupPanel } from './BackupPanel'

function setup() {
  return render(
    <FavoritesProvider>
      <BackupPanel properties={[]} />
    </FavoritesProvider>,
  )
}

const backupFile = (obj: unknown, name = 'backup.json') =>
  new File([JSON.stringify(obj)], name, { type: 'application/json' })

describe('BackupPanel', () => {
  it('imports a valid backup and reports what was added', async () => {
    setup()
    const file = backupFile({
      app: 'chicago-affordable-housing',
      version: 1,
      favorites: [{ id: 'f1' }, { id: 'f2' }],
      notes: [{ propertyId: 'f1', text: 'hello', postedDate: 42 }],
    })
    await userEvent.upload(screen.getByLabelText('Import from file'), file)
    expect(await screen.findByText(/Imported 2 new favorites and 1 new note\./)).toBeInTheDocument()
    expect((await listFavoriteIds()).sort()).toEqual(['f1', 'f2'])
    expect((await listNotes('f1'))[0].text).toBe('hello')
  })

  it('shows an alert for a file that is not a backup and imports nothing', async () => {
    setup()
    const before = (await listFavoriteIds()).sort()
    await userEvent.upload(screen.getByLabelText('Import from file'), backupFile({ hello: 'world' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('not a Chicago Affordable Housing backup')
    expect((await listFavoriteIds()).sort()).toEqual(before)
  })

  it('has labeled export and import controls', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Export favorites and notes' })).toBeInTheDocument()
    expect(screen.getByLabelText('Import from file')).toBeInTheDocument()
  })
})
