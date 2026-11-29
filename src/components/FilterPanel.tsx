import { useId, useState } from 'react'
import type { Filters } from '../types'
import { CommunityCombobox } from './CommunityCombobox'
import { TypeGlossary } from './TypeGlossary'

interface Props {
  filters: Filters
  types: string[]
  communities: string[]
  count: number
  total: number
  onChange: (next: Filters) => void
}

export function FilterPanel({ filters, types, communities, count, total, onChange }: Props) {
  // On narrow screens the filters collapse behind a button; on wide screens CSS always shows them.
  const [open, setOpen] = useState(false)
  const bodyId = useId()

  const toggleType = (t: string) =>
    onChange({
      ...filters,
      types: filters.types.includes(t) ? filters.types.filter((x) => x !== t) : [...filters.types, t],
    })
  const activeCount = filters.types.length + filters.communities.length

  return (
    <section className={`filters${open ? ' open' : ''}`} aria-label="Filters">
      <div className="filters-bar">
        <button
          type="button"
          className="filters-toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((o) => !o)}
        >
          {activeCount > 0 ? `Filters (${activeCount})` : 'Filters'} <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
        <span className="muted" role="status">
          {count} of {total} properties
        </span>
        <button
          type="button"
          disabled={activeCount === 0 && filters.query === ''}
          onClick={() => onChange({ types: [], communities: [], query: '' })}
        >
          Reset
        </button>
      </div>
      <div id={bodyId} className="filters-body">
        <div className="filter-row">
          <CommunityCombobox
            communities={communities}
            selected={filters.communities}
            onChange={(next) => onChange({ ...filters, communities: next })}
          />
        </div>
        <fieldset className="type-chips">
          <legend>Filter by property type</legend>
          {types.map((t) => (
            <label key={t} className={`chip${filters.types.includes(t) ? ' on' : ''}`}>
              <input type="checkbox" checked={filters.types.includes(t)} onChange={() => toggleType(t)} />
              {t}
            </label>
          ))}
        </fieldset>
        <TypeGlossary types={types} />
      </div>
    </section>
  )
}
