import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Backup } from './backup'
import type { Note, Property } from '../types'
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
}

let dbPromise: Promise<IDBPDatabase<CahDB>> | null = null

export function getDb() {
  dbPromise ??= openDB<CahDB>('chicago-affordable-housing', 2, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('cache')
        db.createObjectStore('favorites', { keyPath: 'propertyId' })
        const notes = db.createObjectStore('notes', { keyPath: 'id', autoIncrement: true })
        notes.createIndex('by-property', 'propertyId')
      }
      // Version 2 adds the person's progress with each place. Nothing already stored is touched.
      if (oldVersion < 2) db.createObjectStore('tracking', { keyPath: 'propertyId' })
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
  if (on) await db.put('favorites', { propertyId })
  else await db.delete('favorites', propertyId)
}

export async function listNotes(propertyId: string): Promise<Note[]> {
  const notes = await (await getDb()).getAllFromIndex('notes', 'by-property', propertyId)
  return notes.sort((a, b) => b.postedDate - a.postedDate)
}

export async function addNote(propertyId: string, text: string) {
  return (await getDb()).add('notes', { propertyId, text, postedDate: Date.now() } as Note)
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
