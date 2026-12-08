import { useId, useRef, useState } from 'react'
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Label,
} from '@headlessui/react'
import { useT } from '../i18n/useLanguage'

interface Props {
  communities: string[]
  selected: string[]
  onChange: (next: string[]) => void
}

/** Matches where a word starts with the text come first, then mid-word matches. */
function rankMatches(communities: string[], needle: string): string[] {
  const startsWord = (name: string) => name.toLowerCase().split(/[\s-]+/).some((w) => w.startsWith(needle))
  const hits = communities.filter((c) => c.toLowerCase().includes(needle))
  return [...hits.filter(startsWord), ...hits.filter((c) => !startsWord(c))]
}

export function CommunityCombobox({ communities, selected, onChange }: Props) {
  const t = useT()
  const [query, setQuery] = useState('')
  const chipsId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const needle = query.trim().toLowerCase()
  const matches = needle ? rankMatches(communities, needle) : communities

  // In multi-select mode the typed text would otherwise stay in the box after picking an option.
  const handleChange = (next: string[]) => {
    onChange(next)
    setQuery('')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="community-filter">
      <Combobox multiple immediate value={selected} onChange={handleChange} onClose={() => setQuery('')}>
        <Label className="combo-label">{t.filters.community}</Label>
        <div className="combo-box">
          <ComboboxInput
            ref={inputRef}
            className="combo-input"
            placeholder={t.filters.searchCommunities}
            autoComplete="off"
            aria-describedby={selected.length > 0 ? chipsId : undefined}
            displayValue={() => ''}
            onChange={(e) => setQuery(e.target.value)}
          />
          <ComboboxButton className="combo-toggle" aria-label={t.filters.showAllCommunities}>
            <span aria-hidden="true">▾</span>
          </ComboboxButton>
          <ComboboxOptions className="combo-options">
            {matches.length === 0 && <div className="combo-empty">{t.filters.noMatchingCommunities}</div>}
            {matches.map((c) => (
              <ComboboxOption key={c} value={c} className="combo-option">
                {({ selected: isSelected }) => (
                  <>
                    <span className="combo-check" aria-hidden="true">
                      {isSelected ? '✓' : ''}
                    </span>
                    {c}
                  </>
                )}
              </ComboboxOption>
            ))}
          </ComboboxOptions>
        </div>
      </Combobox>
      <span className="sr-only" role="status">
        {query ? t.filters.communitiesMatch(matches.length) : ''}
      </span>
      {selected.length > 0 && (
        <ul id={chipsId} className="selected-chips" aria-label={t.filters.selectedCommunities}>
          {selected.map((c) => (
            <li key={c}>
              <button
                type="button"
                className="chip-remove"
                aria-label={t.filters.remove(c)}
                onClick={() => onChange(selected.filter((x) => x !== c))}
              >
                {c} <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
