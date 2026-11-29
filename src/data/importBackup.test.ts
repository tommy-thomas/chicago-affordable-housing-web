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
    expect(first).toEqual({ favoritesAdded: 1, notesAdded: 1, notesSkipped: 1, trackingAdded: 0 })
    expect((await listFavoriteIds()).sort()).toEqual(['keep', 'new'])
    expect((await listNotes('keep')).map((n) => n.text)).toEqual(['existing note'])
    expect((await listNotes('new')).map((n) => n.text)).toEqual(['imported'])
  })

  it('is idempotent when the same file is imported twice', async () => {
    const f = file(['x'], [{ propertyId: 'x', text: 'again', postedDate: 5 }])
    await importBackup(f)
    const second = await importBackup(f)
    expect(second).toEqual({ favoritesAdded: 0, notesAdded: 0, notesSkipped: 1, trackingAdded: 0 })
    expect(await listNotes('x')).toHaveLength(1)
  })
})

describe('importing progress', () => {
  const withProgress = (tracking: unknown[]) =>
    parseBackup(JSON.stringify({ app: 'chicago-affordable-housing', version: 1, favorites: [], notes: [], tracking }))

  it('fills in places with no record and never overwrites one that exists', async () => {
    const { saveTracking, listTracking } = await import('./db')
    await saveTracking({ propertyId: 'mine', status: 'denied', date: '2026-01-01', updatedAt: 1 })
    const result = await importBackup(
      withProgress([
        { propertyId: 'mine', status: 'applied', date: '2026-02-02', updatedAt: 2 },
        { propertyId: 'fresh', status: 'called', date: '2026-03-03', updatedAt: 3 },
      ]),
    )
    expect(result.trackingAdded).toBe(1)
    const all = Object.fromEntries((await listTracking()).map((t) => [t.propertyId, t.status]))
    expect(all).toMatchObject({ mine: 'denied', fresh: 'called' })
  })
})
