import { en } from '../i18n/en'
import type { Note, Property } from '../types'
import { cleanDate, isStatusId, type Tracking } from './tracking'

/** Why a backup file was refused. The code says it in the reader's language; the message is the English words. */
export type BackupErrorCode = keyof typeof en.backup.errors

export class BackupError extends Error {
  readonly code: BackupErrorCode
  constructor(code: BackupErrorCode) {
    super(en.backup.errors[code])
    this.name = 'BackupError'
    this.code = code
  }
}

export const BACKUP_APP = 'chicago-affordable-housing'
export const BACKUP_VERSION = 1

const MAX_ITEMS = 5000
const MAX_TEXT = 5000
const MAX_ID = 64

export interface BackupNote {
  propertyId: string
  propertyName?: string
  text: string
  postedDate: number
}

export interface Backup {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  exportedAt: string
  favorites: { id: string; name?: string }[]
  notes: BackupNote[]
  /** Progress with each place. Optional in a file, so backups made before this existed still import. */
  tracking: BackupTracking[]
}

export interface BackupTracking extends Tracking {
  propertyName?: string
}

/** Build a backup. Property names are included only so the file is readable by a person. */
export function buildBackup(
  favoriteIds: string[],
  notes: Note[],
  properties: Property[],
  tracking: Tracking[] = [],
  now: Date = new Date(),
): Backup {
  const names = new Map(properties.map((p) => [p.id, p.name]))
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    favorites: favoriteIds.map((id) => ({ id, name: names.get(id) })),
    notes: notes.map((n) => ({
      propertyId: n.propertyId,
      propertyName: names.get(n.propertyId),
      text: n.text,
      postedDate: n.postedDate,
    })),
    tracking: tracking.map((t) => ({ ...t, propertyName: names.get(t.propertyId) })),
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function cleanId(v: unknown): string {
  if (typeof v !== 'string' || v === '' || v.length > MAX_ID) throw new BackupError('invalidId')
  return v
}

/** Validate untrusted file contents. Only known fields are kept. Throws an Error with a readable message. */
export function parseBackup(raw: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new BackupError('notJson')
  }
  if (!isRecord(data) || data.app !== BACKUP_APP) throw new BackupError('notBackup')
  if (data.version !== BACKUP_VERSION) throw new BackupError('newerVersion')
  if (!Array.isArray(data.favorites) || !Array.isArray(data.notes)) throw new BackupError('missingLists')
  if (data.favorites.length > MAX_ITEMS || data.notes.length > MAX_ITEMS) throw new BackupError('tooLarge')

  const favorites = data.favorites.map((f) => {
    if (!isRecord(f)) throw new BackupError('invalidFavorite')
    return { id: cleanId(f.id) }
  })

  const notes = data.notes.map((n): BackupNote => {
    if (!isRecord(n)) throw new BackupError('invalidNote')
    if (typeof n.text !== 'string' || n.text.length > MAX_TEXT) throw new BackupError('invalidNote')
    if (typeof n.postedDate !== 'number' || !Number.isFinite(n.postedDate)) throw new BackupError('invalidNoteDate')
    return { propertyId: cleanId(n.propertyId), text: n.text, postedDate: n.postedDate }
  })

  const rawTracking = data.tracking === undefined ? [] : data.tracking
  if (!Array.isArray(rawTracking) || rawTracking.length > MAX_ITEMS) throw new BackupError('invalidProgressList')
  const tracking = rawTracking.map((t): BackupTracking => {
    if (!isRecord(t) || !isStatusId(t.status)) throw new BackupError('invalidProgress')
    const date = cleanDate(t.date ?? '')
    if (date === null) throw new BackupError('invalidProgressDate')
    const updatedAt = typeof t.updatedAt === 'number' && Number.isFinite(t.updatedAt) ? t.updatedAt : 0
    return { propertyId: cleanId(t.propertyId), status: t.status, date, updatedAt }
  })

  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '',
    favorites,
    notes,
    tracking,
  }
}

/** Uses the local calendar date, not UTC, so an evening export isn't labeled with tomorrow's date. */
export function backupFileName(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `chicago-housing-finder-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}
