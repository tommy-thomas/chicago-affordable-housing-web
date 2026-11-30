import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Backup } from './backup'
import type { Note, Property } from '../types'
import { requestPersistence } from './persist'
import type { Known } from './relink'
import { readDraft, writeDraft } from './drafts'
import type { Tracking } from './tracking'

interface CahDB extends DBSchema {
  cache: { key: string; value: { properties: Property[]; fetchedAt: number } }
  favorites: { key: string; value: { propertyId: string } }
  notes: {
    key: number
    value: Note
    indexes: { 'by-property': string }
  }
  tracking: { key: string; value: Tracking }
  known: { key: string; value: Known }
}

let dbPromise: Promise<IDBPDatabase<CahDB>> | null = null

export function getDb() {
  dbPromise ??= openDB<CahDB>('chicago-affordable-housing', 3, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('cache')
        db.createObjectStore('favorites', { keyPath: 'propertyId' })
        const notes = db.createObjectStore('notes', { keyPath: 'id', autoIncrement: true })
        notes.createIndex('by-property', 'propertyId')
      }
      // Version 2 adds the person's progress with each place. Nothing already stored is touched.
      if (oldVersion < 2) db.createObjectStore('tracking', { keyPath: 'propertyId' })
      // Version 3 adds what is remembered about saved places, so they can be found again if the City renames them.
      if (oldVersion < 3) db.createObjectStore('known', { keyPath: 'propertyId' })
    },
  })
  return dbPromise
}

export async function readCache() {
  return (await getDb()).get('cache', 'properties')
}

export async function writeCache(properties: Property[]) {
  await (await getDb()).put('cache', { properties, fetchedAt: Date.now() }, 'properties')
}

export async function listFavoriteIds(): Promise<string[]> {
  return (await (await getDb()).getAll('favorites')).map((f) => f.propertyId)
}

export async function setFavorite(propertyId: string, on: boolean) {
  const db = await getDb()
  if (on) {
    await db.put('favorites', { propertyId })
    void requestPersistence()
  } else await db.delete('favorites', propertyId)
}

export async function listNotes(propertyId: string): Promise<Note[]> {
  const notes = await (await getDb()).getAllFromIndex('notes', 'by-property', propertyId)
  return notes.sort((a, b) => b.postedDate - a.postedDate)
}

export async function addNote(propertyId: string, text: string) {
  const id = await (await getDb()).add('notes', { propertyId, text, postedDate: Date.now() } as Note)
  void requestPersistence()
  return id
}

export async function updateNote(note: Note, text: string) {
  await (await getDb()).put('notes', { ...note, text })
}

export async function deleteNote(id: number) {
  await (await getDb()).delete('notes', id)
}

export async function listAllNotes(): Promise<Note[]> {
  return (await getDb()).getAll('notes')
}

export async function listTracking(): Promise<Tracking[]> {
  return (await getDb()).getAll('tracking')
}

export async function saveTracking(t: Tracking) {
  await (await getDb()).put('tracking', t)
  void requestPersistence()
}

export async function deleteTracking(propertyId: string) {
  await (await getDb()).delete('tracking', propertyId)
}

export interface ImportResult {
  favoritesAdded: number
  notesAdded: number
  notesSkipped: number
  trackingAdded: number
}

/** Merge a backup into local data. Nothing is overwritten or deleted; duplicates are skipped. */
export async function importBackup(backup: Backup): Promise<ImportResult> {
  const db = await getDb()
  const tx = db.transaction(['favorites', 'notes', 'tracking'], 'readwrite')
  const tracking = tx.objectStore('tracking')
  const favorites = tx.objectStore('favorites')
  const notes = tx.objectStore('notes')

  const existingFavorites = new Set((await favorites.getAll()).map((f) => f.propertyId))
  const noteKey = (n: { propertyId: string; postedDate: number; text: string }) =>
    JSON.stringify([n.propertyId, n.postedDate, n.text])
  const existingNotes = new Set((await notes.getAll()).map(noteKey))

  const result: ImportResult = { favoritesAdded: 0, notesAdded: 0, notesSkipped: 0, trackingAdded: 0 }
  for (const f of backup.favorites) {
    if (existingFavorites.has(f.id)) continue
    await favorites.put({ propertyId: f.id })
    existingFavorites.add(f.id)
    result.favoritesAdded++
  }
  for (const n of backup.notes) {
    const key = noteKey(n)
    if (existingNotes.has(key)) {
      result.notesSkipped++
      continue
    }
    await notes.add({ propertyId: n.propertyId, text: n.text, postedDate: n.postedDate } as Note)
    existingNotes.add(key)
    result.notesAdded++
  }
  // Progress already recorded here is kept as it is; the file only fills in places with none.
  for (const t of backup.tracking) {
    if (await tracking.get(t.propertyId)) continue
    await tracking.put(t)
    result.trackingAdded++
  }
  await tx.done
  return result
}

export async function listKnown(): Promise<Known[]> {
  return (await getDb()).getAll('known')
}

/** Every property id the person has saved anything for: a favorite, a note, or progress. */
export async function listSavedIds(): Promise<string[]> {
  const db = await getDb()
  const [favorites, notes, tracking] = await Promise.all([db.getAllKeys('favorites'), db.getAll('notes'), db.getAllKeys('tracking')])
  return [...new Set([...favorites, ...notes.map((n) => n.propertyId), ...tracking])]
}

export async function putKnown(items: Known[]) {
  if (items.length === 0) return
  const tx = (await getDb()).transaction('known', 'readwrite')
  for (const k of items) await tx.store.put(k)
  await tx.done
}

/**
 * Move everything saved under an old id to a new one: the favorite, the notes, the progress and the remembered details
 * (and any unsaved note draft). Anything already saved under the new id is left alone. Does nothing for an empty plan.
 */
export async function relinkIds(plan: Map<string, string>) {
  if (plan.size === 0) return
  const db = await getDb()
  const tx = db.transaction(['favorites', 'notes', 'tracking', 'known'], 'readwrite')
  for (const [oldId, newId] of plan) {
    if (await tx.objectStore('favorites').get(oldId)) {
      await tx.objectStore('favorites').delete(oldId)
      await tx.objectStore('favorites').put({ propertyId: newId })
    }
    const notes = await tx.objectStore('notes').index('by-property').getAll(oldId)
    for (const n of notes) await tx.objectStore('notes').put({ ...n, propertyId: newId })
    const t = await tx.objectStore('tracking').get(oldId)
    if (t) {
      await tx.objectStore('tracking').delete(oldId)
      if (!(await tx.objectStore('tracking').get(newId))) await tx.objectStore('tracking').put({ ...t, propertyId: newId })
    }
    await tx.objectStore('known').delete(oldId)
  }
  await tx.done
  for (const [oldId, newId] of plan) {
    const draft = readDraft(oldId)
    if (draft && !readDraft(newId)) writeDraft(newId, draft)
    writeDraft(oldId, '')
  }
}
