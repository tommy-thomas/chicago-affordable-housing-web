import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation, useMatch, useNavigate, useSearchParams } from 'react-router-dom'
import { FilterPanel } from '../components/FilterPanel'
import { BackToTop } from '../components/BackToTop'
import { AreaControl } from '../components/AreaControl'
import { ListHeader } from '../components/ListHeader'
import { ResultSummary } from '../components/ResultSummary'
import { SearchBar } from '../components/SearchBar'
import { PropertyList } from '../components/PropertyList'
import { PropertyTable } from '../components/PropertyTable'
import { TableToolbar } from '../components/TableToolbar'
import { ViewSwitch } from '../components/ViewSwitch'
import { LazyPropertyMap } from '../components/LazyPropertyMap'
import { PropertyPanel } from '../components/PropertyPanel'
import type { OpenedFrom } from '../components/PropertyLink'
import { PHONE_WIDTH } from '../data/layout'
import { boundsKey, formatArea, inBounds, parseArea, rankByDistance, type Bounds } from '../data/geo'
import { parseSort, sortProperties, type SortKey } from '../data/sort'
import { visibleCount } from '../data/paging'
import { ShowMore } from '../components/ShowMore'
import { EmptyResults } from '../components/EmptyResults'
import { announce } from '../data/announce'
import { csvFilename, downloadCsv, propertiesToCsv } from '../data/csv'
import { parseTableSort, sortAnnouncement, sortByColumn, tableSortFromList, tableSortToParam, type TableSort } from '../data/tableSort'
import { applyFilters, filtersToParams, parseFilters, uniqueSorted } from '../data/filters'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useAbovePanes } from '../hooks/useAbovePanes'
import { useMapArea } from '../hooks/useMapArea'
import { takeOpener } from '../hooks/propertyOpener'
import { useNearMe } from '../hooks/useNearMe'
import { useScrollMemory } from '../hooks/useScrollMemory'
import { useProperties } from '../hooks/useProperties'
import type { Filters } from '../types'

export function ExplorePage() {
  const { data, isPending, error, refetch } = useProperties()
  const openId = useMatch('/property/:id')?.params.id
  const openName = data?.find((x) => x.id === openId)?.name
  useDocumentTitle(openId !== undefined ? (openName ?? 'Property not found') : 'Find affordable housing')
  const navigate = useNavigate()
  const location = useLocation()
  const listRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLDivElement>(null)
  const exploreRef = useRef<HTMLDivElement>(null)
  const panesRef = useRef<HTMLDivElement>(null)
  // On phones the list is not boxed in: it flows down the page, so the page is what scrolls.
  const phone = useMediaQuery(PHONE_WIDTH)
  const detailsOpen = openId !== undefined
  // On a phone the details cover everything, so the page behind them must not be reachable.
  const modal = detailsOpen && phone
  // Larger screens: the map and list fill the rest of the window exactly, however tall the filters above them are.
  // The panes only exist once the data has loaded, so wait for that: the effect has to run after they are on the page.
  useAbovePanes(exploreRef, panesRef, !phone && !isPending && !error)
  const [params, setParams] = useSearchParams()
  // The table is for larger screens; a phone that opens a table link gets the map.
  const wantsTable = params.get('view') === 'table'
  const table = wantsTable && !phone
  const view = table ? 'table' : params.get('view') === 'list' ? 'list' : 'map'
  const filters = useMemo(() => parseFilters(params), [params])

  const properties = useMemo(() => data ?? [], [data])
  const filtered = useMemo(() => applyFilters(properties, filters), [properties, filters])
  const nearMe = useNearMe()
  // The location itself is never stored or put in the URL.
  const distances = useMemo(
    () => (nearMe.location ? new Map(rankByDistance(filtered, nearMe.location).map((r) => [r.property.id, r.miles])) : undefined),
    [filtered, nearMe.location],
  )
  // The map area lives in the address, so a refresh or a shared link keeps it. Replacing (not adding) entries keeps Back
  // from stepping through every area the person tried.
  const area = useMemo(() => parseArea(params.get('area')), [params])
  const setArea = useCallback(
    (next: Bounds | null) =>
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          if (next) p.set('area', formatArea(next))
          else p.delete('area')
          return p
        },
        { replace: true },
      ),
    [setParams],
  )
  const { canSearchArea, applyArea, clearArea, resetViewport, onUserMove } = useMapArea(area, setArea)
  // The table has no map to move, so a map area does not apply to it.
  const inArea = useMemo(() => (area && !table ? filtered.filter((p) => inBounds(p, area)) : filtered), [filtered, area, table])
  // With a location, nearest first is the natural default; otherwise A-Z. Choosing a sort overrides it.
  const requestedSort = parseSort(params.get('sort'))
  const sortKey: SortKey = requestedSort && (requestedSort !== 'nearest' || distances) ? requestedSort : distances ? 'nearest' : 'name'
  const shown = useMemo(() => sortProperties(inArea, sortKey, distances), [inArea, sortKey, distances])
  // The table's own order: clicking a column heading sorts by it; until then it follows the list's order.
  const requestedTableSort = parseTableSort(params.get('tsort'))
  const tableSort: TableSort =
    requestedTableSort && (requestedTableSort.column !== 'distance' || distances) ? requestedTableSort : tableSortFromList(sortKey)
  const tableRows = useMemo(() => (table ? sortByColumn(shown, tableSort, distances) : shown), [table, shown, tableSort, distances])
  // Previous / Next follow whichever order is on screen.
  const ordered = table ? tableRows : shown
  // Long lists show a batch at a time. A new search, filter, sort, area or view starts again from the first batch; the
  // open property is always included, so its row is there when the details close.
  const listKey = `${filtersToParams(filters).toString()}|${sortKey}|${area ? boundsKey(area) : ''}|${view}|${table ? tableSortToParam(tableSort) : ''}`
  const [more, setMore] = useState({ key: listKey, extra: 0 })
  // When the list changes, forget the batches revealed for the old one (React lets state be reset during render like this).
  if (more.key !== listKey) setMore({ key: listKey, extra: 0 })
  const extra = more.key === listKey ? more.extra : 0
  const openIndex = openId === undefined ? -1 : ordered.findIndex((x) => x.id === openId)
  const visible = visibleCount(extra, openIndex, ordered.length)
  const focusAfterMore = useRef<string | null>(null)
  const showMore = () => {
    // Focus goes to the first new row, because the button it was on moves down with the end of the list.
    focusAfterMore.current = ordered[visible]?.id ?? null
    setMore({ key: listKey, extra: visible })
  }
  useEffect(() => {
    const id = focusAfterMore.current
    if (!id) return
    focusAfterMore.current = null
    document.querySelector<HTMLElement>(`[data-property-id="${id}"] a`)?.focus()
  }, [visible])
  // The open property: the map goes to it, and Previous / Next step through the list as it is shown now.
  const focus = useMemo(() => {
    const p = openId === undefined ? undefined : properties.find((x) => x.id === openId)
    return p && p.lat !== null && p.lng !== null ? { id: p.id, lat: p.lat, lng: p.lng } : null
  }, [properties, openId])
  const neighbors = useMemo(() => {
    const i = openId === undefined ? -1 : ordered.findIndex((x) => x.id === openId)
    return i < 0 ? {} : { previous: ordered[i - 1], next: ordered[i + 1] }
  }, [ordered, openId])
  const types = useMemo(() => uniqueSorted(properties.map((p) => p.propertyType)), [properties])
  const communities = useMemo(() => uniqueSorted(properties.map((p) => p.communityArea)), [properties])

  // Back from a property returns to the same place in the list; a new search, filter or sort starts at the top.
  useScrollMemory(listRef, `${filtersToParams(filters).toString()}|${sortKey}|${area ? boundsKey(area) : ''}|${view}`, !isPending && !error, {
    scrollsWithPage: phone && view === 'list',
    stickyOffset: () => toggleRef.current?.offsetHeight ?? 0,
  })

  // Moving to a new location starts a new search, so drop any map-area limit. (Not on first load: a shared link keeps its area.)
  const firstLocation = useRef(true)
  useEffect(() => {
    if (firstLocation.current) {
      firstLocation.current = false
      return
    }
    clearArea()
    // Only a change of location matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nearMe.location])

  // Closing: go back to wherever the details were opened from (such as Favorites); otherwise to the list, with the
  // same search and filters, replacing the entry so Back does not step through closed details.
  const closeDetails = useCallback(() => {
    const origin = (location.state as OpenedFrom | null)?.origin
    if (origin && origin !== '/') navigate(-1)
    else navigate({ pathname: '/', search: location.search }, { replace: true })
  }, [location.state, location.search, navigate])

  // When the details close, put focus back on the link that opened them, without moving the page.
  const wasOpen = useRef<string | undefined>(undefined)
  useEffect(() => {
    const previous = wasOpen.current
    wasOpen.current = openId
    if (previous !== undefined && openId === undefined) {
      const row = document.querySelector<HTMLElement>(`[data-property-id="${previous}"] .property-link`)
      ;(takeOpener(previous) ?? row)?.focus({ preventScroll: true })
    }
  }, [openId])

  const canReset = filters.audiences.length > 0 || filters.types.length > 0 || filters.communities.length > 0 || filters.query !== ''
  const reset = () => update({ audiences: [], types: [], communities: [], query: '' })
  const searchBar = (variant: 'top' | 'list', children?: ReactNode) => (
    <SearchBar
      variant={variant}
      query={filters.query}
      onQuery={(query) => update({ ...filters, query })}
      nearMeStatus={nearMe.status}
      nearMeError={nearMe.error}
      onNearMe={nearMe.request}
      onClearNearMe={nearMe.clear}
    >
      {children}
    </SearchBar>
  )

  const withKept = (p: URLSearchParams) => {
    if (view === 'list' || view === 'table') p.set('view', view)
    const sort = params.get('sort')
    if (sort) p.set('sort', sort)
    const tsort = params.get('tsort')
    if (tsort) p.set('tsort', tsort)
    return p
  }
  const update = (next: Filters) => {
    // The new address below leaves the map area out; just forget the pending "Search this area" offer.
    resetViewport()
    setParams(withKept(filtersToParams(next)), { replace: true })
  }
  const setSort = (sort: SortKey) => {
    const p = new URLSearchParams(params)
    p.set('sort', sort)
    setParams(p, { replace: true })
  }
  const setTableSort = (next: TableSort) => {
    const p = new URLSearchParams(params)
    p.set('tsort', tableSortToParam(next))
    setParams(p, { replace: true })
    // Re-sorting makes no sound of its own, so say it.
    announce(sortAnnouncement(next))
  }
  const setLayout = (layout: 'panes' | 'table') => {
    const p = new URLSearchParams(params)
    if (layout === 'table') p.set('view', 'table')
    else p.delete('view')
    setParams(p, { replace: true })
  }
  const setView = (v: 'map' | 'list') => {
    const p = new URLSearchParams(params)
    if (v === 'list') p.set('view', 'list')
    else p.delete('view')
    setParams(p, { replace: true })
  }

  // What to say, along with the count, when there is nothing to show.
  const emptyMessage =
    shown.length > 0 ? '' : filtered.length === 0 ? 'No properties match your search and filters.' : area !== null && !table ? 'No properties in this map area.' : ''
  const empty = (
    <EmptyResults
      nothingMatches={filtered.length === 0}
      canReset={canReset}
      onReset={reset}
      areaActive={area !== null && !table}
      onShowAll={clearArea}
    />
  )

  if (isPending) return <p className="status" role="status">Loading locations…</p>
  if (error)
    return (
      <div className="status" role="alert">
        <p>Could not load housing data: {error.message}</p>
        <button type="button" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    )

  return (
    <div className={`explore view-${view}`} ref={exploreRef}>
      <h1 className="sr-only">Find affordable rental housing in Chicago</h1>
      <div className="view-toggle" role="group" aria-label="View" ref={toggleRef} inert={modal}>
        <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
          Map
        </button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
          List
        </button>
      </div>
      <div inert={modal}>
        {/* Phones keep the search at the top, because the list is hidden while the Map view is showing. */}
        {phone && searchBar('top')}
        <FilterPanel
          filters={filters}
          types={types}
          communities={communities}
          count={shown.length}
          total={properties.length}
          onChange={update}
          showBar={phone}
          emptyMessage={emptyMessage}
          aside={!phone && <ViewSwitch layout={table ? 'table' : 'panes'} onChange={setLayout} />}
        />
      </div>
      <div className="panes" ref={panesRef}>
        {table ? (
          <div className="pane pane-table" inert={detailsOpen}>
            <TableToolbar count={shown.length} onDownload={() => downloadCsv(propertiesToCsv(tableRows), csvFilename())}>
              {searchBar(
                'list',
                <ResultSummary count={shown.length} total={properties.length} canReset={canReset} onReset={reset} resetFirst compact emptyMessage={emptyMessage} />,
              )}
            </TableToolbar>
            <div className="table-scroll" id="results" ref={listRef} tabIndex={-1}>
              <PropertyTable properties={tableRows.slice(0, visible)} sort={tableSort} onSort={setTableSort} distances={distances} selectedId={openId} empty={empty} />
              <ShowMore shown={visible} total={tableRows.length} onMore={showMore} />
            </div>
          </div>
        ) : (
          <>
          {/* The map adds many keyboard stops; let keyboard users jump past it to the same results as a list. */}
          <a
            href="#results"
            className="skip-link skip-map"
            onClick={(e) => {
              e.preventDefault()
              listRef.current?.focus()
            }}
          >
            Skip the map and go to the list
          </a>
          <div className="pane pane-map" inert={modal}>
            {filtered.length === 0 && (
            <p className="map-empty">No properties match your search and filters. Change or reset them to see pins.</p>
          )}
          <LazyPropertyMap properties={filtered} userLocation={nearMe.location} onUserMove={onUserMove} focus={focus} highlight viewArea={area} />
            <AreaControl canSearch={canSearchArea} active={area !== null} count={shown.length} onSearch={applyArea} onClear={clearArea} />
          </div>
          <div className="pane pane-list" id="results" ref={listRef} tabIndex={-1} inert={detailsOpen}>
            <ListHeader
              count={shown.length}
              areaActive={area !== null}
              sort={sortKey}
              canSortByDistance={distances !== undefined}
              onSort={setSort}
              onShowAll={clearArea}
            >
              {/* Larger screens: the search, Near me, Reset and the count sit under the Sort by menu, pinned with it. */}
              {!phone &&
                searchBar(
                  'list',
                  <ResultSummary count={shown.length} total={properties.length} canReset={canReset} onReset={reset} resetFirst compact emptyMessage={emptyMessage} />,
                )}
            </ListHeader>
            <PropertyList properties={shown.slice(0, visible)} distances={distances} selectedId={openId} empty={empty} />
            <ShowMore shown={visible} total={shown.length} onMore={showMore} />
          </div>
          </>
        )}
        {openId !== undefined && <PropertyPanel properties={properties} id={openId} phone={phone} neighbors={neighbors} onClose={closeDetails} />}
      </div>
      {/* On a phone the list flows down the page, so getting back to the search and filters is a long scroll. */}
      <BackToTop
        enabled={phone && view === 'list' && !modal}
        onTop={() => document.getElementById('main')?.focus({ preventScroll: true })}
      />
    </div>
  )
}
