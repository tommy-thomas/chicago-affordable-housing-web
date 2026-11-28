import { useCallback, useEffect, useState } from 'react'
import { addNote, deleteNote, listNotes, updateNote } from '../data/db'
import type { Note } from '../types'

export function Notes({ propertyId }: { propertyId: string }) {
  const [notes, setNotes] = useState<Note[]>([])
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<Note | null>(null)

  const refresh = useCallback(() => listNotes(propertyId).then(setNotes).catch(() => {}), [propertyId])
  useEffect(() => {
    void refresh()
  }, [refresh])

  const save = async () => {
    const text = draft.trim()
    if (!text) return
    if (editing) await updateNote(editing, text)
    else await addNote(propertyId, text)
    setDraft('')
    setEditing(null)
    await refresh()
  }

  return (
    <section aria-label="Notes">
      <h2>Notes</h2>
      <p className="muted">Notes are saved only in this browser.</p>
      <label>
        {editing ? 'Edit note' : 'Add a note'}
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} />
      </label>
      <div className="row">
        <button type="button" onClick={save} disabled={!draft.trim()}>
          Save
        </button>
        {editing && (
          <button
            type="button"
            onClick={() => {
              setEditing(null)
              setDraft('')
            }}
          >
            Cancel
          </button>
        )}
      </div>
      <ul className="notes">
        {notes.map((n) => (
          <li key={n.id}>
            <p>{n.text}</p>
            <span className="muted">{new Date(n.postedDate).toLocaleString()}</span>
            <div className="row">
              <button
                type="button"
                onClick={() => {
                  setEditing(n)
                  setDraft(n.text)
                }}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteNote(n.id)
                  if (editing?.id === n.id) {
                    setEditing(null)
                    setDraft('')
                  }
                  await refresh()
                }}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
