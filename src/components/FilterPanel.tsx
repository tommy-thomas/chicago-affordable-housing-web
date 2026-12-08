import { useId, useState, type ReactNode } from 'react'
import { AUDIENCES } from '../data/audiences'
import { audienceName, typeName } from '../i18n/names'
import { localeOf } from '../i18n/languages'
import { useLanguage } from '../i18n/useLanguage'
import type { Filters } from '../types'
import { CommunityCombobox } from './CommunityCombobox'
import { ResultSummary } from './ResultSummary'
import { TypeGlossary } from './TypeGlossary'

interface Props {
  filters: Filters
  types: string[]
  communities: string[]
  count: number
  total: number
  onChange: (next: Filters) => void
  /**
   * Show the bar with the Filters button, the count and Reset. Phones need it (the filters collapse behind the button);
   * on larger screens the count and Reset live under the search box instead.
   */
  showBar?: boolean
  /** Extra controls at the right end of the first row on larger screens (the layout switch). */
  aside?: ReactNode
  /** Said with the count when nothing matches. */
  emptyMessage?: string
}

export function FilterPanel({ filters, types, communities, count, total, onChange, showBar = true, aside, emptyMessage }: Props) {
  // On narrow screens the filters collapse behind a button; on wide screens CSS always shows them.
  const [open, setOpen] = useState(false)
  const bodyId = useId()
  const { language, t } = useLanguage()
  // Types are listed alphabetically by the name the reader sees.
  const typesByName = [...types].sort((a, b) => typeName(t, a).localeCompare(typeName(t, b), localeOf(language)))

  const toggleType = (t: string) =>
    onChange({
      ...filters,
      types: filters.types.includes(t) ? filters.types.filter((x) => x !== t) : [...filters.types, t],
    })
  const toggleAudience = (id: string) =>
    onChange({
      ...filters,
      audiences: filters.audiences.includes(id) ? filters.audiences.filter((x) => x !== id) : [...filters.audiences, id],
    })
  const activeCount = filters.audiences.length + filters.types.length + filters.communities.length

  return (
    <section className={`filters${open ? ' open' : ''}`} aria-label={t.filters.region}>
      {showBar && (
        <div className="filters-bar">
          <button
            type="button"
            className="filters-toggle"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((o) => !o)}
          >
            {t.filters.button(activeCount)} <span aria-hidden="true">{open ? '▴' : '▾'}</span>
          </button>
          <ResultSummary
            count={count}
            total={total}
            canReset={activeCount > 0 || filters.query !== ''}
            onReset={() => onChange({ audiences: [], types: [], communities: [], query: '' })}
            emptyMessage={emptyMessage}
          />
        </div>
      )}
      <div id={bodyId} className="filters-body">
        <div className="filter-row">
          <CommunityCombobox
            communities={communities}
            selected={filters.communities}
            onChange={(next) => onChange({ ...filters, communities: next })}
          />
        </div>
        <fieldset className="type-chips audience-chips">
          <legend>{t.filters.housingFor}</legend>
          {AUDIENCES.map((a) => (
            <label key={a.id} className={`chip${filters.audiences.includes(a.id) ? ' on' : ''}`}>
              <input type="checkbox" checked={filters.audiences.includes(a.id)} onChange={() => toggleAudience(a.id)} />
              {audienceName(t, a.id)}
            </label>
          ))}
          <p className="muted audience-note">
            A property can fit more than one group, and the City's list does not say who qualifies. Always confirm with the property.
          </p>
        </fieldset>
        {aside && <div className="filters-aside">{aside}</div>}
        <fieldset className="type-chips">
          <legend>{t.filters.byType}</legend>
          {typesByName.map((type) => (
            <label key={type} className={`chip${filters.types.includes(type) ? ' on' : ''}`}>
              <input type="checkbox" checked={filters.types.includes(type)} onChange={() => toggleType(type)} />
              {typeName(t, type)}
            </label>
          ))}
        </fieldset>
        <TypeGlossary types={types} />
      </div>
    </section>
  )
}
