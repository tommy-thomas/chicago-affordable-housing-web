import { beforeEach, describe, expect, it } from 'vitest'
import { addNote, deleteTracking, getDb, listFavoriteIds, listKnown, listNotes, listSavedIds, listTracking, saveTracking, setFavorite } from './db'
import { readDraft, writeDraft } from './drafts'
import { reconcileSavedData } from './savedData'
import type { Property } from '../types'

const mk = (id: string, name: string, address: string, lat = 41.9, lng = -87.6): Property => ({ id, name, address, lat, lng }) as Property

async function wipe() {
  const db = await getDb()
  for (const store of ['favorites', 'notes', 'tracking', 'known'] as const) await db.clear(store)
}
beforeEach(wipe)

describe('reconcileSavedData', () => {
  it('remembers the details of saved places that are in the list', async () => {
    await setFavorite('a', true)
    const r = await reconcileSavedData([mk('a', 'Alpha', '1 Main'), mk('z', 'Zed', '9 Z St')])
    expect(r).toEqual({ relinked: 0, orphans: [] })
    expect(await listKnown()).toEqual([{ propertyId: 'a', name: 'Alpha', address: '1 Main', lat: 41.9, lng: -87.6 }])
  })

  it('moves favorite, notes, progress and a draft to the new id when the City renames a place', async () => {
    await setFavorite('a', true)
    await addNote('a', 'called Monday')
    await saveTracking({ propertyId: 'a', status: 'applied', date: '2026-11-02', updatedAt: 5 })
    writeDraft('a', 'half a note')
    await reconcileSavedData([mk('a', 'Alpha', '1 Main')]) // an earlier visit: the place is known

    const r = await reconcileSavedData([mk('a2', 'Alpha Apartments', '1 Main')])
    expect(r.relinked).toBe(1)
    expect(r.orphans).toEqual([])
    expect(await listFavoriteIds()).toEqual(['a2'])
    expect((await listNotes('a2')).map((n) => n.text)).toEqual(['called Monday'])
    expect(await listNotes('a')).toEqual([])
    expect(await listTracking()).toMatchObject([{ propertyId: 'a2', status: 'applied', date: '2026-11-02' }])
    expect((await listKnown()).map((k) => k.propertyId)).toEqual(['a2'])
    expect(readDraft('a2')).toBe('half a note')
    expect(readDraft('a')).toBe('')
    await deleteTracking('a2')
  })

  it('reports a saved place the City no longer has, with what was remembered about it, and keeps its data', async () => {
    await setFavorite('gone', true)
    await addNote('gone', 'keep me')
    await reconcileSavedData([mk('gone', 'Old Place', '5 Old Rd')])
    const r = await reconcileSavedData([mk('other', 'Other', '7 Other St', 10, 10)])
    expect(r.relinked).toBe(0)
    expect(r.orphans).toEqual([{ propertyId: 'gone', name: 'Old Place', address: '5 Old Rd' }])
    expect(await listFavoriteIds()).toEqual(['gone'])
    expect((await listNotes('gone')).map((n) => n.text)).toEqual(['keep me'])
  })

  it('reports a saved place it never knew with no details', async () => {
    await setFavorite('mystery', true)
    const r = await reconcileSavedData([mk('x', 'X', '1 X St')])
    expect(r.orphans).toEqual([{ propertyId: 'mystery', name: '', address: '' }])
  })

  it('changes nothing when run again', async () => {
    await setFavorite('a', true)
    await reconcileSavedData([mk('a', 'Alpha', '1 Main')])
    await reconcileSavedData([mk('a2', 'Alpha Apartments', '1 Main')])
    const r = await reconcileSavedData([mk('a2', 'Alpha Apartments', '1 Main')])
    expect(r).toEqual({ relinked: 0, orphans: [] })
    expect(await listSavedIds()).toEqual(['a2'])
  })

  it('never overwrites progress the person already has under the new id', async () => {
    await setFavorite('a', true)
    await saveTracking({ propertyId: 'a', status: 'denied', date: '', updatedAt: 1 })
    await reconcileSavedData([mk('a', 'Alpha', '1 Main')])
    // The new id is not saved yet, so the move happens; but if progress were already there it is left alone.
    await saveTracking({ propertyId: 'a2', status: 'applied', date: '', updatedAt: 2 })
    await reconcileSavedData([mk('a2', 'Alpha Apartments', '1 Main')])
    const all = Object.fromEntries((await listTracking()).map((t) => [t.propertyId, t.status]))
    expect(all.a2).toBe('applied')
  })
})

describe('relinkIds', () => {
  it('never replaces progress already saved under the new id, and still clears the old one', async () => {
    await saveTracking({ propertyId: 'old', status: 'denied', date: '', updatedAt: 1 })
    await saveTracking({ propertyId: 'new', status: 'applied', date: '', updatedAt: 2 })
    const { relinkIds } = await import('./db')
    await relinkIds(new Map([['old', 'new']]))
    expect(Object.fromEntries((await listTracking()).map((t) => [t.propertyId, t.status]))).toEqual({ new: 'applied' })
  })
  it('does nothing for an empty plan', async () => {
    await setFavorite('keep', true)
    const { relinkIds } = await import('./db')
    await relinkIds(new Map())
    expect(await listFavoriteIds()).toEqual(['keep'])
  })
})
