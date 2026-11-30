/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from './App'
import { SiteFooter } from './components/SiteFooter'
import { parseBackup, backupFileName, BACKUP_APP } from './data/backup'
import { csvFilename } from './data/csv'
import { SITE_NAME, SITE_SHORT_NAME } from './data/site'

const root = resolve(import.meta.dirname, '..')
const read = (p: string) => readFileSync(resolve(root, p), 'utf8')

describe('the website is called Chicago Housing Finder', () => {
  it('has one name, defined once', () => {
    expect(SITE_NAME).toBe('Chicago Housing Finder')
    expect(SITE_SHORT_NAME).toBe('Housing Finder')
  })

  it('shows it in the header and the footer', async () => {
    render(
      <MemoryRouter initialEntries={['/info']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: SITE_NAME })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(`${SITE_NAME}`)
  })

  it('shows it in the footer on its own', () => {
    render(
      <MemoryRouter>
        <SiteFooter />
      </MemoryRouter>,
    )
    expect(screen.getByRole('contentinfo')).toHaveTextContent(`© ${new Date().getFullYear()} ${SITE_NAME}`)
  })

  it('uses it in the browser tab, the install name and the icon title', () => {
    expect(read('index.html')).toContain(`<title>${SITE_NAME}</title>`)
    const manifest = JSON.parse(read('public/manifest.webmanifest'))
    expect(manifest.name).toBe(SITE_NAME)
    expect(manifest.short_name).toBe(SITE_SHORT_NAME)
    expect(read('public/favicon.svg')).toContain(`<title>${SITE_NAME}</title>`)
  })

  it('names the files people download after it', () => {
    expect(csvFilename(new Date(2026, 0, 2))).toBe('chicago-housing-finder-2026-01-02.csv')
    expect(backupFileName(new Date(2026, 0, 2))).toBe('chicago-housing-finder-backup-2026-01-02.json')
  })

  it('no longer shows the old name anywhere a visitor can read it', () => {
    for (const file of ['index.html', 'public/manifest.webmanifest', 'public/favicon.svg', 'src/App.tsx', 'src/data/site.ts', 'src/data/backup.ts', 'src/pages/InfoPage.tsx', 'src/components/PrintableList.tsx']) {
      expect(read(file), file).not.toMatch(/Chicago Affordable Housing/)
    }
  })

  it('still reads backup files made under the old name, because the file\'s inside identifier did not change', () => {
    expect(BACKUP_APP).toBe('chicago-affordable-housing')
    const old = JSON.stringify({ app: 'chicago-affordable-housing', version: 1, favorites: [{ id: 'a' }], notes: [] })
    expect(parseBackup(old).favorites).toEqual([{ id: 'a' }])
  })

  it('keeps the saved-data names that would lose people\'s favorites and notes if changed', () => {
    expect(read('src/data/db.ts')).toContain("openDB<CahDB>('chicago-affordable-housing'")
    expect(read('src/data/dataDate.ts')).toContain("'chicago-affordable-housing:data-date'")
  })
})
