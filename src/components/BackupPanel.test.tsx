import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { listFavoriteIds, listNotes } from '../data/db'
import { FavoritesProvider } from '../hooks/FavoritesProvider'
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
    expect(screen.getByRole('button', { name: 'Export favorites, notes and progress' })).toBeInTheDocument()
    expect(screen.getByLabelText('Import from file')).toBeInTheDocument()
  })
})

describe('BackupPanel and progress', () => {
  it('imports progress from a file and says so', async () => {
    setup()
    const file = backupFile({
      app: 'chicago-affordable-housing',
      version: 1,
      favorites: [],
      notes: [],
      tracking: [{ propertyId: 'zz1', status: 'called', date: '2026-11-01', updatedAt: 1 }],
    })
    await userEvent.upload(screen.getByLabelText('Import from file'), file)
    expect(await screen.findByText(/progress for 1 place/)).toBeInTheDocument()
    const { listTracking } = await import('../data/db')
    expect((await listTracking()).map((t) => t.propertyId)).toContain('zz1')
  })
})

describe('BackupPanel and storage protection', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'storage')
  const withPersisted = (value: boolean) =>
    Object.defineProperty(navigator, 'storage', { configurable: true, value: { persisted: async () => value, persist: async () => value } })

  it('says the browser agreed to keep the data', async () => {
    const { resetPersistence } = await import('../data/persist')
    resetPersistence()
    withPersisted(true)
    setup()
    expect(await screen.findByText('Your browser has agreed to keep this data.')).toBeInTheDocument()
    if (original) Object.defineProperty(navigator, 'storage', original)
  })

  it('warns, and points to the backup, when the browser has not', async () => {
    const { resetPersistence } = await import('../data/persist')
    resetPersistence()
    withPersisted(false)
    setup()
    expect(await screen.findByText(/may clear this data if the computer runs low on space\. Export a backup/)).toBeInTheDocument()
    if (original) Object.defineProperty(navigator, 'storage', original)
  })
})
