import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Note, Property } from '../types'

interface CahDB extends DBSchema {
  cache: { key: string; value: { properties: Property[]; fetchedAt: number } }
  favorites: { key: string; value: { propertyId: string } }
  notes: {
    key: number
    value: Note
    indexes: { 'by-property': string }
  }
}

let dbPromise: Promise<IDBPDatabase<CahDB>> | null = null

export function getDb() {
  dbPromise ??= openDB<CahDB>('chicago-affordable-housing', 1, {
    upgrade(db) {
      db.createObjectStore('cache')
      db.createObjectStore('favorites', { keyPath: 'propertyId' })
      const notes = db.createObjectStore('notes', { keyPath: 'id', autoIncrement: true })
      notes.createIndex('by-property', 'propertyId')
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
