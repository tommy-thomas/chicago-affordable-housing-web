import { useCallback, useEffect, useState } from 'react'
import { addNote, deleteNote, listNotes, updateNote } from '../data/db'
import { readDraft, writeDraft } from '../data/drafts'
import { localeOf } from '../i18n/languages'
import { useLanguage } from '../i18n/useLanguage'
import type { Note } from '../types'

export function Notes({ propertyId }: { propertyId: string }) {
  const { language, t } = useLanguage()
  const [notes, setNotes] = useState<Note[]>([])
  const [initialDraft] = useState(() => readDraft(propertyId))
  const [draft, setDraft] = useState(initialDraft)
  const [editing, setEditing] = useState<Note | null>(null)

  const refresh = useCallback(() => listNotes(propertyId).then(setNotes).catch(() => {}), [propertyId])
  useEffect(() => {
    void refresh()
  }, [refresh])

  // Only new-note text is stored as a draft; edits of an existing note are not.
  const changeDraft = (text: string) => {
    setDraft(text)
    if (!editing) writeDraft(propertyId, text)
  }

  const finish = () => {
    setEditing(null)
    setDraft(readDraft(propertyId))
  }

  const save = async () => {
    const text = draft.trim()
    if (!text) return
    if (editing) {
      await updateNote(editing, text)
    } else {
      await addNote(propertyId, text)
      writeDraft(propertyId, '')
      setDraft('')
    }
    setEditing(null)
    if (editing) setDraft(readDraft(propertyId))
    await refresh()
  }

  return (
    <section aria-label={t.notes.heading}>
      <h3>{t.notes.heading}</h3>
      <p className="muted">{t.notes.savedHere}</p>
      <label>
        {editing ? t.notes.edit : t.notes.add}
        <textarea value={draft} onChange={(e) => changeDraft(e.target.value)} rows={3} />
      </label>
      {!editing && initialDraft !== '' && draft === initialDraft && (
        <p className="muted" role="status">
          {t.notes.draftRestored}
        </p>
      )}
      <div className="row">
        <button type="button" onClick={save} disabled={!draft.trim()}>
          {t.notes.save}
        </button>
        {editing && (
          <button type="button" onClick={finish}>
            {t.notes.cancel}
          </button>
        )}
      </div>
      <ul className="notes">
        {notes.map((n) => (
          <li key={n.id}>
            <p>{n.text}</p>
            <span className="muted">{new Date(n.postedDate).toLocaleString(localeOf(language))}</span>
            <div className="row">
              <button
                type="button"
                onClick={() => {
                  setEditing(n)
                  setDraft(n.text)
                }}
              >
                {t.notes.editButton}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteNote(n.id)
                  if (editing?.id === n.id) finish()
                  await refresh()
                }}
              >
                {t.notes.delete}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
