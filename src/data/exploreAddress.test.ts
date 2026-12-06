import { describe, expect, it } from 'vitest'
import { readView, withArea, withFilters, withLayout, withSort, withTableSort, withView } from './exploreAddress'

const q = (s: string) => new URLSearchParams(s)
const none = { audiences: [], types: [], communities: [], query: '' }
const text = (p: URLSearchParams) => decodeURIComponent(p.toString())

describe('readView', () => {
  it('is the map unless the address says otherwise', () => {
    expect(readView(q(''), false)).toBe('map')
    expect(readView(q('view=nonsense'), false)).toBe('map')
  })
  it('reads the list and the table', () => {
    expect(readView(q('view=list'), false)).toBe('list')
    expect(readView(q('view=list'), true)).toBe('list')
    expect(readView(q('view=table'), false)).toBe('table')
  })
  it('gives a phone the map when the address asks for the table', () => {
    expect(readView(q('view=table'), true)).toBe('map')
  })
})

describe('withFilters (a new search or filter)', () => {
  it('replaces the filters', () => {
    const next = withFilters(q('q=old&type=ARO'), { ...none, query: 'new', types: ['Senior'] }, 'map')
    expect(text(next)).toBe('type=Senior&q=new')
  })
  it('drops the map area, since a new search starts over', () => {
    expect(text(withFilters(q('area=1,2,3,4&q=a'), { ...none, query: 'b' }, 'map'))).toBe('q=b')
  })
  it('keeps the list or table view, the sort and the table sort', () => {
    expect(text(withFilters(q('view=list&sort=units'), { ...none, query: 'a' }, 'list'))).toBe('q=a&view=list&sort=units')
    expect(text(withFilters(q('view=table&sort=units&tsort=units:asc'), { ...none, query: 'a' }, 'table'))).toBe(
      'q=a&view=table&sort=units&tsort=units:asc',
    )
  })
  it('does not add a view for the map, which is the default', () => {
    expect(text(withFilters(q(''), { ...none, query: 'a' }, 'map'))).toBe('q=a')
  })
  it('goes by the view on screen, so a phone that was sent a table link does not keep it', () => {
    expect(text(withFilters(q('view=table'), { ...none, query: 'a' }, 'map'))).toBe('q=a')
  })
  it('puts a group, a community and a type in', () => {
    const next = withFilters(q(''), { audiences: ['seniors'], types: ['ARO'], communities: ['Loop'], query: '' }, 'map')
    expect(next.getAll('for')).toEqual(['seniors'])
    expect(next.getAll('type')).toEqual(['ARO'])
    expect(next.getAll('community')).toEqual(['Loop'])
  })
  it('does not change the address it was given', () => {
    const before = q('area=1,2,3,4&sort=units')
    withFilters(before, { ...none, query: 'a' }, 'map')
    expect(before.toString()).toBe('area=1%2C2%2C3%2C4&sort=units')
  })
})

describe('the other changes keep everything else', () => {
  const start = q('q=a&for=seniors&area=1,2,3,4&sort=units&view=list&tsort=units:asc')
  const keeps = (next: URLSearchParams, except: string) => {
    for (const key of ['q', 'for', 'area', 'sort', 'view', 'tsort']) if (key !== except) expect(next.get(key)).toBe(start.get(key))
  }

  it('withSort sets the sort', () => {
    const next = withSort(start, 'units-asc')
    expect(next.get('sort')).toBe('units-asc')
    keeps(next, 'sort')
  })
  it('withTableSort sets the table sort', () => {
    const next = withTableSort(start, { column: 'community', dir: 'desc' })
    expect(next.get('tsort')).toBe('community:desc')
    keeps(next, 'tsort')
  })
  it('withLayout: the table sets view=table, the panes take the view out', () => {
    const table = withLayout(start, 'table')
    expect(table.get('view')).toBe('table')
    keeps(table, 'view')
    const panes = withLayout(start, 'panes')
    expect(panes.has('view')).toBe(false)
    keeps(panes, 'view')
  })
  it('withView: the list sets view=list, the map takes the view out (even from the table)', () => {
    expect(withView(q('view=table'), 'list').get('view')).toBe('list')
    const map = withView(start, 'map')
    expect(map.has('view')).toBe(false)
    keeps(map, 'view')
    expect(withView(q('view=table'), 'map').has('view')).toBe(false)
  })
  it('withArea sets a short area, or takes it out', () => {
    const set = withArea(start, { south: 41.78, west: -87.62, north: 41.8, east: -87.58 })
    expect(set.get('area')).toBe('41.78,-87.62,41.8,-87.58')
    keeps(set, 'area')
    const cleared = withArea(start, null)
    expect(cleared.has('area')).toBe(false)
    keeps(cleared, 'area')
  })
  it('none of them changes the address it was given', () => {
    const before = start.toString()
    withSort(start, 'units-asc')
    withTableSort(start, { column: 'name', dir: 'asc' })
    withLayout(start, 'table')
    withView(start, 'map')
    withArea(start, null)
    expect(start.toString()).toBe(before)
  })
})
