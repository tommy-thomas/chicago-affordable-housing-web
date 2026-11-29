import { useState, type ChangeEvent } from 'react'
import { backupFileName, buildBackup, parseBackup } from '../data/backup'
import { importBackup, listAllNotes, listFavoriteIds } from '../data/db'
import { useFavorites } from '../hooks/useFavorites'
import type { Property } from '../types'

type Message = { kind: 'ok' | 'error'; text: string }

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function BackupPanel({ properties }: { properties: Property[] }) {
  const { reload } = useFavorites()
  const [message, setMessage] = useState<Message | null>(null)

  const exportData = async () => {
    try {
      const [ids, notes] = await Promise.all([listFavoriteIds(), listAllNotes()])
      const backup = buildBackup(ids, notes, properties)
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = backupFileName()
      link.click()
      URL.revokeObjectURL(url)
      setMessage({
        kind: 'ok',
        text: `Exported ${plural(ids.length, 'favorite')} and ${plural(notes.length, 'note')}.`,
      })
    } catch {
      setMessage({ kind: 'error', text: 'Could not export your data.' })
    }
  }

  const importData = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const backup = parseBackup(await file.text())
      const r = await importBackup(backup)
      await reload()
      const skipped = r.notesSkipped > 0 ? ` (${plural(r.notesSkipped, 'duplicate note')} skipped)` : ''
      setMessage({
        kind: 'ok',
        text: `Imported ${plural(r.favoritesAdded, 'new favorite')} and ${plural(r.notesAdded, 'new note')}${skipped}.`,
      })
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Could not import that file.' })
    } finally {
      input.value = ''
    }
  }

  return (
    <section className="backup" aria-labelledby="backup-heading">
      <h2 id="backup-heading">Back up and restore</h2>
      <p className="muted">
        Your favorites and notes live only in this browser. Export them to a file to keep a copy or move them to another
        browser or computer. Importing adds to what you already have and never deletes anything.
      </p>
      <div className="row">
        <button type="button" onClick={exportData}>
          Export favorites and notes
        </button>
        <label className="file-button">
          Import from file
          <input type="file" accept="application/json,.json" onChange={importData} />
        </label>
      </div>
      <p role={message?.kind === 'error' ? 'alert' : 'status'} className={message?.kind === 'error' ? 'error-text' : 'muted'}>
        {message?.text}
      </p>
    </section>
  )
}
