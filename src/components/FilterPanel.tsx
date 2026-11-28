import type { Filters } from '../types'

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
  const active = filters.types.length > 0 || filters.community !== ''

  return (
    <section className="filters" aria-label="Filters">
      <div className="filter-row">
        <label>
          Community
          <select
            value={filters.community}
            onChange={(e) => onChange({ ...filters, community: e.target.value })}
          >
            <option value="">All communities</option>
            {communities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <span className="muted" role="status">
          {count} of {total} properties
        </span>
        <button type="button" disabled={!active} onClick={() => onChange({ types: [], community: '' })}>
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
