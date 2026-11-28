import { describe, expect, it } from 'vitest'
import { addNote, deleteNote, listFavoriteIds, listNotes, setFavorite, updateNote } from './db'

describe('user data storage', () => {
  it('toggles favorites', async () => {
    await setFavorite('a', true)
    await setFavorite('b', true)
    await setFavorite('a', false)
    expect(await listFavoriteIds()).toEqual(['b'])
  })

  it('adds, edits and deletes notes per property', async () => {
    const id = await addNote('p1', 'first')
    await addNote('p2', 'other')
    let notes = await listNotes('p1')
    expect(notes.map((n) => n.text)).toEqual(['first'])
    await updateNote(notes[0], 'edited')
    notes = await listNotes('p1')
    expect(notes[0].text).toBe('edited')
    await deleteNote(id as number)
    expect(await listNotes('p1')).toEqual([])
    expect(await listNotes('p2')).toHaveLength(1)
  })
})
