import { describe, expect, it } from 'vitest'
import { parseBackup } from './backup'
import { addNote, importBackup, listAllNotes, listFavoriteIds, listNotes, setFavorite } from './db'

const file = (favorites: string[], notes: { propertyId: string; text: string; postedDate: number }[]) =>
  parseBackup(
    JSON.stringify({ app: 'chicago-affordable-housing', version: 1, favorites: favorites.map((id) => ({ id })), notes }),
  )

describe('importBackup', () => {
  it('merges without deleting existing data and skips duplicates', async () => {
    await setFavorite('keep', true)
    await addNote('keep', 'existing note')
    const [existing] = await listAllNotes()

    const first = await importBackup(
      file(['keep', 'new'], [
        { propertyId: 'keep', text: 'existing note', postedDate: existing.postedDate },
        { propertyId: 'new', text: 'imported', postedDate: 1000 },
      ]),
    )
    expect(first).toEqual({ favoritesAdded: 1, notesAdded: 1, notesSkipped: 1 })
    expect((await listFavoriteIds()).sort()).toEqual(['keep', 'new'])
    expect((await listNotes('keep')).map((n) => n.text)).toEqual(['existing note'])
    expect((await listNotes('new')).map((n) => n.text)).toEqual(['imported'])
  })

  it('is idempotent when the same file is imported twice', async () => {
    const f = file(['x'], [{ propertyId: 'x', text: 'again', postedDate: 5 }])
    await importBackup(f)
    const second = await importBackup(f)
    expect(second).toEqual({ favoritesAdded: 0, notesAdded: 0, notesSkipped: 1 })
    expect(await listNotes('x')).toHaveLength(1)
  })
})
