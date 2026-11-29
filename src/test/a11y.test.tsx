import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AreaControl } from '../components/AreaControl'
import { BackupPanel } from '../components/BackupPanel'
import { CommunityCombobox } from '../components/CommunityCombobox'
import { FavoriteButton } from '../components/FavoriteButton'
import { FilterPanel } from '../components/FilterPanel'
import { HowToApply } from '../components/HowToApply'
import { ListHeader } from '../components/ListHeader'
import { Notes } from '../components/Notes'
import { PropertyList } from '../components/PropertyList'
import { ResultSummary } from '../components/ResultSummary'
import { SearchBar } from '../components/SearchBar'
import { TypeGlossary } from '../components/TypeGlossary'
import { FavoritesProvider } from '../hooks/FavoritesProvider'
import { TYPE_INFO } from '../data/propertyTypes'
import type { Property } from '../types'
import { axeViolations } from './axe'

const noop = () => {}
const property = {
  id: 'a', name: 'Alpha Court', address: '1 Main St', propertyType: 'Senior', units: 12, communityArea: 'Loop', phone: '773-292-6360',
} as Property

const cases: [string, () => React.ReactElement][] = [
  ['FilterPanel with active filters', () => (
    <FilterPanel filters={{ audiences: [], types: ['ARO'], communities: ['Loop'], query: '' }} types={['ARO', 'Senior']} communities={['Loop', 'Avondale']} count={5} total={10} onChange={noop} />
  )],
  ['SearchBar (idle)', () => <SearchBar query="" onQuery={noop} nearMeStatus="idle" nearMeError={null} onNearMe={noop} onClearNearMe={noop} />],
  ['SearchBar (active)', () => <SearchBar query="main" onQuery={noop} nearMeStatus="ready" nearMeError={null} onNearMe={noop} onClearNearMe={noop} />],
  ['SearchBar (error)', () => <SearchBar query="" onQuery={noop} nearMeStatus="error" nearMeError="Location access was blocked." onNearMe={noop} onClearNearMe={noop} />],
  ['CommunityCombobox with selections', () => <CommunityCombobox communities={['Loop', 'Avondale']} selected={['Loop']} onChange={noop} />],
  ['TypeGlossary open', () => <TypeGlossary types={Object.keys(TYPE_INFO)} defaultOpen />],
  ['HowToApply', () => <HowToApply />],
  ['PropertyList with distances', () => <MemoryRouter><PropertyList properties={[property]} distances={new Map([['a', 0.5]])} /></MemoryRouter>],
  ['ListHeader', () => <ListHeader count={34} areaActive={false} sort="name" canSortByDistance={false} onSort={noop} onShowAll={noop} />],
  ['ListHeader limited to the map area, with Nearest', () => <ListHeader count={5} areaActive sort="nearest" canSortByDistance onSort={noop} onShowAll={noop} />],
  ['ResultSummary', () => <ResultSummary count={5} total={10} canReset onReset={noop} />],
  ['ResultSummary, compact with Reset first', () => <ResultSummary count={5} total={10} canReset={false} onReset={noop} resetFirst compact />],
  ['SearchBar in the list header with Reset and the count', () => (
    <SearchBar variant="list" query="" onQuery={noop} nearMeStatus="idle" nearMeError={null} onNearMe={noop} onClearNearMe={noop}>
      <ResultSummary count={5} total={10} canReset onReset={noop} resetFirst compact />
    </SearchBar>
  )],
  ['FilterPanel without its bar', () => <FilterPanel filters={{ audiences: [], types: [], communities: [], query: '' }} types={['ARO']} communities={['Loop']} count={5} total={10} onChange={noop} showBar={false} />],
  ['AreaControl offering a search', () => <AreaControl canSearch active={false} count={0} onSearch={noop} onClear={noop} />],
  ['AreaControl with an active area', () => <AreaControl canSearch={false} active count={5} onSearch={noop} onClear={noop} />],
  ['Notes', () => <Notes propertyId="a11y" />],
  ['FavoriteButton', () => <FavoritesProvider><FavoriteButton id="a" name="Alpha Court" /></FavoritesProvider>],
  ['BackupPanel', () => <FavoritesProvider><BackupPanel properties={[]} /></FavoritesProvider>],
]

describe('accessibility (axe)', () => {
  it.each(cases)('%s has no violations', async (_name, ui) => {
    const { container } = render(ui())
    expect(await axeViolations(container)).toEqual([])
  })

  it('the community combobox has no violations while its list is open', async () => {
    const { container } = render(<CommunityCombobox communities={['Loop', 'Avondale']} selected={[]} onChange={noop} />)
    await userEvent.click(container.querySelector('input') as HTMLInputElement)
    expect(container.querySelector('[role="listbox"]')).not.toBeNull()
    expect(await axeViolations(container)).toEqual([])
  })
})
