import { useState, type ChangeEvent } from 'react'
import { BackupError, backupFileName, buildBackup, parseBackup } from '../data/backup'
import { importBackup, listAllNotes, listFavoriteIds, listTracking } from '../data/db'
import { usePersistence } from '../data/persist'
import { useTracking } from '../hooks/useTracking'
import { useFavorites } from '../hooks/useFavorites'
import { useT } from '../i18n/useLanguage'
import type { Property } from '../types'

type Message = { kind: 'ok' | 'error'; text: string }

export function BackupPanel({ properties }: { properties: Property[] }) {
  const t = useT()
  const { reload } = useFavorites()
  const progress = useTracking()
  const [message, setMessage] = useState<Message | null>(null)
  const persistence = usePersistence()

  const exportData = async () => {
    try {
      const [ids, notes, tracking] = await Promise.all([listFavoriteIds(), listAllNotes(), listTracking()])
      const backup = buildBackup(ids, notes, properties, tracking)
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = backupFileName()
      link.click()
      URL.revokeObjectURL(url)
      setMessage({
        kind: 'ok',
        text: t.backup.exported(ids.length, notes.length, tracking.length),
      })
    } catch {
      setMessage({ kind: 'error', text: t.backup.exportFailed })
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
      await progress.reload()
      setMessage({ kind: 'ok', text: t.backup.imported(r.favoritesAdded, r.notesAdded, r.trackingAdded, r.notesSkipped) })
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof BackupError ? t.backup.errors[err.code] : t.backup.importFailed })
    } finally {
      input.value = ''
    }
  }

  return (
    <section className="backup" aria-labelledby="backup-heading">
      <h2 id="backup-heading">{t.backup.heading}</h2>
      <p className="muted">{t.backup.intro}</p>
      {persistence === 'kept' && <p className="muted">{t.backup.kept}</p>}
      {persistence === 'at-risk' && <p className="muted">{t.backup.atRisk}</p>}
      <div className="row">
        <button type="button" onClick={exportData}>
          {t.backup.exportButton}
        </button>
        <label className="file-button">
          {t.backup.importButton}
          <input type="file" accept="application/json,.json" onChange={importData} />
        </label>
      </div>
      <p role={message?.kind === 'error' ? 'alert' : 'status'} className={message?.kind === 'error' ? 'error-text' : 'muted'}>
        {message?.text}
      </p>
    </section>
  )
}
