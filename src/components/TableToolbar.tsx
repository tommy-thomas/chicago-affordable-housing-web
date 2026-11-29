import type { ReactNode } from 'react'
import { pluralize } from '../data/format'

interface Props {
  count: number
  onDownload: () => void
  /** The search box, Near me and Reset. */
  children?: ReactNode
}

/** Sits above the table: how many rows, and the button that saves them as a spreadsheet file. */
export function TableToolbar({ count, onDownload, children }: Props) {
  return (
    <div className="list-head table-head">
      <h2 className="list-title">{pluralize(count, 'property', 'properties')}</h2>
      {children && <div className="list-head-extra">{children}</div>}
      <button type="button" onClick={onDownload} disabled={count === 0}>
        Download CSV
      </button>
    </div>
  )
}
