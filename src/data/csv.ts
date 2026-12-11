import { en, type Messages } from '../i18n/en'
import { typeName } from '../i18n/names'
import type { Property } from '../types'

/**
 * One cell, quoted when it has to be. A cell that starts with = + - @ (or a tab or return) is read as a formula by
 * spreadsheet programs, which can run commands from a file someone else made, so those get a leading apostrophe.
 */
export function csvCell(value: string | number | null): string {
  let text = value === null ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(text) && typeof value !== 'number') text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/**
 * The properties as CSV text, in the order given. Contains only the City's data, never favorites, notes or location.
 * The column headings and the property type are in the reader's language.
 */
export function propertiesToCsv(properties: Property[], t: Messages = en): string {
  const rows = properties.map((p) =>
    [p.name, p.address, p.zip, p.communityArea, typeName(t, p.propertyType), p.units, p.phone, p.managementCompany, p.lat, p.lng].map(csvCell).join(','),
  )
  return [t.csv.headers.join(','), ...rows].join('\r\n') + '\r\n'
}

export function csvFilename(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `chicago-housing-finder-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`
}

/** Saves text as a file through the browser. A leading byte-order mark lets Excel read accented letters correctly. */
export function downloadCsv(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
