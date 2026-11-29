import { describe, expect, it } from 'vitest'
import { backupFileName, buildBackup, parseBackup } from './backup'
import type { Note, Property } from '../types'

const property = { id: 'abc', name: 'Hairpin Lofts' } as Property
const note: Note = { id: 7, propertyId: 'abc', text: 'call Monday', postedDate: 1700000000000 }

describe('backup format', () => {
  it('round-trips favorites and notes and drops local note ids', () => {
    const backup = buildBackup(['abc'], [note], [property], [], new Date('2026-11-28T12:00:00Z'))
    expect(backup.favorites).toEqual([{ id: 'abc', name: 'Hairpin Lofts' }])
    const parsed = parseBackup(JSON.stringify(backup))
    expect(parsed.favorites).toEqual([{ id: 'abc' }])
    expect(parsed.notes).toEqual([{ propertyId: 'abc', text: 'call Monday', postedDate: 1700000000000 }])
    expect(parsed.exportedAt).toBe('2026-11-28T12:00:00.000Z')
  })

  it('names the file by date', () => {
    expect(backupFileName(new Date(2026, 10, 28, 23, 30))).toBe('chicago-affordable-housing-backup-2026-11-28.json')
  })

  const valid = { app: 'chicago-affordable-housing', version: 1, favorites: [], notes: [] }
  it.each([
    ['not json', 'nope{', /not valid JSON/],
    ['wrong app', JSON.stringify({ ...valid, app: 'other' }), /not a Chicago Affordable Housing backup/],
    ['newer version', JSON.stringify({ ...valid, version: 2 }), /newer version/],
    ['missing arrays', JSON.stringify({ app: valid.app, version: 1 }), /missing/],
    ['array root', '[]', /not a Chicago Affordable Housing backup/],
    ['bad favorite', JSON.stringify({ ...valid, favorites: [{ id: 5 }] }), /invalid property id/],
    ['empty id', JSON.stringify({ ...valid, favorites: [{ id: '' }] }), /invalid property id/],
    ['overlong id', JSON.stringify({ ...valid, favorites: [{ id: 'x'.repeat(65) }] }), /invalid property id/],
    ['note with number text', JSON.stringify({ ...valid, notes: [{ propertyId: 'a', text: 1, postedDate: 1 }] }), /invalid note/],
    ['note with bad date', JSON.stringify({ ...valid, notes: [{ propertyId: 'a', text: 'x', postedDate: 'today' }] }), /invalid note date/],
    ['huge note', JSON.stringify({ ...valid, notes: [{ propertyId: 'a', text: 'x'.repeat(5001), postedDate: 1 }] }), /invalid note/],
  ])('rejects %s', (_name, raw, message) => {
    expect(() => parseBackup(raw)).toThrow(message)
  })

  it('ignores unknown fields instead of keeping them', () => {
    const raw = JSON.stringify({ ...valid, evil: '<script>', notes: [{ propertyId: 'a', text: 'x', postedDate: 1, html: '<b>' }] })
    const parsed = parseBackup(raw)
    expect(parsed).not.toHaveProperty('evil')
    expect(parsed.notes[0]).toEqual({ propertyId: 'a', text: 'x', postedDate: 1 })
  })
})

describe('backup of progress', () => {
  const base = { app: 'chicago-affordable-housing', version: 1, favorites: [], notes: [] }
  const entry = { propertyId: 'abc', status: 'applied', date: '2026-11-20', updatedAt: 5 }

  it('round-trips progress with each place', () => {
    const backup = buildBackup(['abc'], [], [property], [entry], new Date('2026-11-28T12:00:00Z'))
    expect(backup.tracking[0]).toMatchObject({ ...entry, propertyName: 'Hairpin Lofts' })
    expect(parseBackup(JSON.stringify(backup)).tracking).toEqual([entry])
  })
  it('still reads a backup made before progress existed', () => {
    expect(parseBackup(JSON.stringify(base)).tracking).toEqual([])
  })
  it('rejects an unknown status, a bad date, or a list that is not a list', () => {
    expect(() => parseBackup(JSON.stringify({ ...base, tracking: [{ ...entry, status: 'bogus' }] }))).toThrow(/progress/)
    expect(() => parseBackup(JSON.stringify({ ...base, tracking: [{ ...entry, date: 'soon' }] }))).toThrow(/date/)
    expect(() => parseBackup(JSON.stringify({ ...base, tracking: 'nope' }))).toThrow(/progress/)
  })
  it('keeps only the known fields of an entry', () => {
    const parsed = parseBackup(JSON.stringify({ ...base, tracking: [{ ...entry, evil: '<script>' }] }))
    expect(parsed.tracking[0]).not.toHaveProperty('evil')
  })
})
