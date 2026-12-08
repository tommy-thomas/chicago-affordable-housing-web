import { useState } from 'react'
import { formatDay, type Tracking } from '../data/tracking'
import { statusName } from '../i18n/names'
import { useLanguage } from '../i18n/useLanguage'
import { SITE_NAME } from '../data/site'
import type { Note, Property } from '../types'

interface Props {
  properties: Property[]
  tracking: Map<string, Tracking>
  notes: Note[]
  includeNotes: boolean
  now?: Date
}

/**
 * The saved places laid out for paper, to take to a caseworker. It is on the page all the time but only shows when
 * printing (the screen version hides it), so it is never read out twice.
 */
export function PrintableList({ properties, tracking, notes, includeNotes, now }: Props) {
  const { language, t: messages } = useLanguage()
  // Worked out once, when the page opens, not on every render.
  const [printed] = useState(() => now ?? new Date())
  return (
    <div className="print-only">
      <p className="print-title">My saved places</p>
      <p>
        {SITE_NAME}. Printed {printed.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}.
      </p>
      <ol className="print-list">
        {properties.map((p) => {
          const t = tracking.get(p.id)
          const mine = includeNotes ? notes.filter((n) => n.propertyId === p.id).sort((a, b) => a.postedDate - b.postedDate) : []
          return (
            <li key={p.id}>
              <h2>{p.name}</h2>
              <p>
                {p.address}
                {p.zip && `, Chicago, IL ${p.zip}`}
                <br />
                {p.propertyType} · {p.units} units · {p.communityArea}
                <br />
                Phone: {p.phone || 'not listed'}
                {p.managementCompany && ` · Managed by ${p.managementCompany}`}
              </p>
              <p>
                <strong>My progress:</strong> {statusName(messages, t?.status ?? 'interested')}
                {t?.date && ` (${formatDay(t.date, language)})`}
              </p>
              {mine.length > 0 && (
                <ul>
                  {mine.map((n) => (
                    <li key={n.id}>
                      {new Date(n.postedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}: {n.text}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
      <p className="print-foot">
        Progress and notes are my own records. This list is from the City of Chicago Data Portal and does not say whether a place has
        openings, so call to confirm.
      </p>
    </div>
  )
}
