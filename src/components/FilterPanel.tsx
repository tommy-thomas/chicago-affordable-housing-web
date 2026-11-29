import type { Filters } from '../types'
import { CommunityCombobox } from './CommunityCombobox'

interface Props {
  filters: Filters
  types: string[]
  communities: string[]
  count: number
  total: number
  onChange: (next: Filters) => void
}

export function FilterPanel({ filters, types, communities, count, total, onChange }: Props) {
  const toggleType = (t: string) =>
    onChange({
      ...filters,
      types: filters.types.includes(t) ? filters.types.filter((x) => x !== t) : [...filters.types, t],
    })
  const active = filters.types.length > 0 || filters.communities.length > 0

  return (
    <section className="filters" aria-label="Filters">
      <div className="filter-row">
        <CommunityCombobox
          communities={communities}
          selected={filters.communities}
          onChange={(next) => onChange({ ...filters, communities: next })}
        />
        <span className="muted" role="status">
          {count} of {total} properties
        </span>
        <button type="button" disabled={!active} onClick={() => onChange({ types: [], communities: [] })}>
          Reset
        </button>
      </div>
      <fieldset className="type-chips">
        <legend>Filter by property type</legend>
        {types.map((t) => (
          <label key={t} className={`chip${filters.types.includes(t) ? ' on' : ''}`}>
            <input
              type="checkbox"
              checked={filters.types.includes(t)}
              onChange={() => toggleType(t)}
            />
            {t}
          </label>
        ))}
      </fieldset>
    </section>
  )
}
