import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import L from 'leaflet'
import { CircleMarker, LayersControl, MapContainer, Marker, Popup, TileLayer, Tooltip, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'
import { AREA_TOLERANCE, rankByDistance, sameBounds, type Bounds, type LatLng } from '../data/geo'
import type { Property } from '../types'
import { setHovered, useHoveredId } from '../hooks/hoveredProperty'
import { typeName } from '../i18n/names'
import { useLanguage } from '../i18n/useLanguage'
import { PropertyLink } from './PropertyLink'

const defaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
})

/** The pin for a property that is open or pointed at: bigger, dark blue, with a white edge, so it stands out. */
const highlightIcon = L.divIcon({
  className: 'pin-highlight',
  html:
    '<svg viewBox="0 0 34 52" width="34" height="52" aria-hidden="true" focusable="false">' +
    '<path d="M17 50C17 50 3 31 3 18a14 14 0 0 1 28 0c0 13-14 32-14 32Z" fill="#0b2f63" stroke="#fff" stroke-width="3"/>' +
    '<circle cx="17" cy="18" r="6" fill="#fff"/></svg>',
  iconSize: [34, 52],
  iconAnchor: [17, 50],
})

/** How close the map zooms when a property opens. It never zooms out from where the person already is. */
const FOCUS_ZOOM = 16

export interface FocusPoint {
  id: string
  lat: number
  lng: number
}

const CHICAGO: [number, number] = [41.8781, -87.6298]

function FitBounds({
  points,
  quietUntil,
  focus,
  area,
}: {
  points: [number, number][]
  quietUntil: MutableRefObject<number>
  focus: MutableRefObject<FocusPoint | null>
  area: MutableRefObject<Bounds | null>
}) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 0) return
    const bounds = L.latLngBounds(points)
    const el = map.getContainer()
    let observer: ResizeObserver | undefined
    // Brief delay so fast typing makes one fit. Also, Leaflet silently ignores a zoom requested while a previous
    // zoom animation is still running, so the fit is not animated; otherwise the map could stay on a stale view.
    const timer = setTimeout(() => {
      // Wait until the container has been laid out; fitting a zero-size map picks the max zoom.
      observer = new ResizeObserver(() => {
        if (el.clientHeight === 0 || el.clientWidth === 0) return
        map.invalidateSize()
        // The map moving itself is not the person moving it; keep the move watcher quiet for a moment.
        quietUntil.current = Date.now() + 800
        // A map area in the address (a shared link, a refresh) is where the person was looking, so show that instead.
        const a = area.current
        if (a) map.fitBounds([[a.south, a.west], [a.north, a.east]], { animate: false })
        else map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15, animate: false })
        // Fitting to the results must not undo going to the property that is open (for example on a shared link).
        if (focus.current) map.setView([focus.current.lat, focus.current.lng], Math.max(map.getZoom(), FOCUS_ZOOM), { animate: false })
        observer?.disconnect()
      })
      observer.observe(el)
    }, 120)
    return () => {
      clearTimeout(timer)
      observer?.disconnect()
    }
  }, [map, points, quietUntil, focus, area])
  return null
}

/**
 * Moves the map to the area in the address when it changes after the map is already up (Back or Forward between
 * addresses). Skipped when the map is already showing about that area, which is the case right after the person
 * presses "Search this area": the map must not shift under them. The first load is handled by FitBounds.
 */
function ShowArea({ area, quietRef }: { area: Bounds | null; quietRef: MutableRefObject<number> }) {
  const map = useMap()
  const first = useRef(true)
  const south = area?.south
  const west = area?.west
  const north = area?.north
  const east = area?.east
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (south === undefined || west === undefined || north === undefined || east === undefined) return
    const el = map.getContainer()
    if (el.clientHeight === 0 || el.clientWidth === 0) return
    const b = map.getBounds()
    if (sameBounds({ south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() }, { south, west, north, east }, AREA_TOLERANCE)) return
    quietRef.current = Date.now() + 800
    map.fitBounds([[south, west], [north, east]], { animate: false })
  }, [map, south, west, north, east, quietRef])
  return null
}

/**
 * Goes to a property when its details open, and marks its pin. If the map is not on screen (a phone showing the
 * list) it stays where it is, because moving a hidden map would surprise the person later.
 */
function FocusOn({ focus, quietRef }: { focus: FocusPoint | null; quietRef: MutableRefObject<number> }) {
  const map = useMap()
  const id = focus?.id
  const lat = focus?.lat
  const lng = focus?.lng
  useEffect(() => {
    if (id === undefined || lat === undefined || lng === undefined) return
    const el = map.getContainer()
    if (el.clientHeight === 0 || el.clientWidth === 0) return
    quietRef.current = Date.now() + 800
    // Not animated: Leaflet ignores a zoom asked for while another is still running.
    map.setView([lat, lng], Math.max(map.getZoom(), FOCUS_ZOOM), { animate: false })
  }, [map, id, lat, lng, quietRef])
  return null
}

/** Draws the highlighted pin for the open property and for the one being pointed at in the list. */
function Highlights({ focus, byId }: { focus: FocusPoint | null; byId: Map<string, FocusPoint> }) {
  const hoveredId = useHoveredId()
  const hovered = hoveredId ? byId.get(hoveredId) : undefined
  const shown = [focus, hovered].filter((x, i, all): x is FocusPoint => !!x && all.findIndex((y) => y?.id === x.id) === i)
  return (
    <>
      {shown.map((f) => (
        <Marker key={f.id} position={[f.lat, f.lng]} icon={highlightIcon} interactive={false} keyboard={false} zIndexOffset={1000} />
      ))}
    </>
  )
}

/**
 * Reports where the map is after the person moved it (dragged, zoomed, used the keyboard or the zoom buttons).
 * Moves the map makes itself, such as fitting to results or resizing, are ignored, so the "Search this area"
 * offer only appears when the person actually moved the map.
 */
function ViewportWatcher({ onUserMove, quietUntil }: { onUserMove: (bounds: Bounds) => void; quietUntil: MutableRefObject<number> }) {
  const map = useMap()
  const lastInput = useRef(0)
  useEffect(() => {
    const el = map.getContainer()
    const mark = () => {
      lastInput.current = Date.now()
    }
    const events = ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel', 'keydown', 'keyup'] as const
    events.forEach((name) => el.addEventListener(name, mark, { passive: true }))
    return () => events.forEach((name) => el.removeEventListener(name, mark))
  }, [map])
  useMapEvents({
    moveend: () => {
      const now = Date.now()
      if (now < quietUntil.current || now - lastInput.current > 2500) return
      const b = map.getBounds()
      onUserMove({ south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() })
    },
  })
  return null
}

/** Leaflet's container is focusable but unnamed. Give it a landmark role and a name for assistive technology. */
function MapLabel({ label }: { label: string }) {
  const map = useMap()
  useEffect(() => {
    const el = map.getContainer()
    el.setAttribute('role', 'region')
    el.setAttribute('aria-label', label)
  }, [map, label])
  return null
}

/** Leaflet names its Layers button itself, in English. Say it in the reader's language. */
function LayersTitle({ title }: { title: string }) {
  const map = useMap()
  useEffect(() => {
    const toggle = map.getContainer().querySelector<HTMLElement>('.leaflet-control-layers-toggle')
    if (toggle) {
      toggle.title = title
      toggle.setAttribute('aria-label', title)
    }
  }, [map, title])
  return null
}

function InvalidateOnResize() {
  const map = useMap()
  useEffect(() => {
    const el = map.getContainer()
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(el)
    return () => observer.disconnect()
  }, [map])
  return null
}

/** When the user's location is known, frame it together with this many of the nearest results. */
const NEAREST_TO_SHOW = 10

interface Props {
  properties: Property[]
  /** Accessible name for the map region. */
  label?: string
  userLocation?: LatLng | null
  /** Called with the visible area after the person moves or zooms the map. */
  onUserMove?: (bounds: Bounds) => void
  /** The property whose details are open: the map goes to it and marks its pin. */
  focus?: FocusPoint | null
  /** Mark the open and pointed-at properties with the bigger pin. Only the main map does; the small map in the details panel shows one property. */
  highlight?: boolean
  /** The map area in the address, if any: the map shows it when it first loads and when it changes. */
  viewArea?: Bounds | null
}

export function PropertyMap({ properties, userLocation = null, label, onUserMove, focus = null, highlight = false, viewArea = null }: Props) {
  const { language, t } = useLanguage()
  const quietUntil = useRef(0)
  const focusRef = useRef<FocusPoint | null>(null)
  const areaRef = useRef<Bounds | null>(null)
  useEffect(() => {
    focusRef.current = focus
    areaRef.current = viewArea
  }, [focus, viewArea])
  useEffect(() => {
    // The map moves itself while it first loads and fits; ignore that so it is not mistaken for the person moving it.
    quietUntil.current = Date.now() + 1500
  }, [])
  const located = useMemo(
    () => properties.filter((p): p is Property & { lat: number; lng: number } => p.lat !== null && p.lng !== null),
    [properties],
  )
  const byId = useMemo(() => new Map(located.map((p) => [p.id, { id: p.id, lat: p.lat, lng: p.lng }])), [located])
  const points = useMemo(() => {
    const shown = userLocation
      ? rankByDistance(located, userLocation).slice(0, NEAREST_TO_SHOW).map((r) => r.property as (typeof located)[number])
      : located
    const list = shown.map((p) => [p.lat, p.lng] as [number, number])
    return userLocation ? [[userLocation.lat, userLocation.lng] as [number, number], ...list] : list
  }, [located, userLocation])

  return (
    <MapContainer center={CHICAGO} zoom={11} className="map" scrollWheelZoom zoomControl={false}>
      {/* Keyed by language: Leaflet reads these names once, when the control is made. */}
      <ZoomControl key={`zoom-${language}`} position="topleft" zoomInTitle={t.map.zoomIn} zoomOutTitle={t.map.zoomOut} />
      <LayersControl key={`layers-${language}`} position="topright">
        <LayersControl.BaseLayer checked name={t.map.street}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name={t.map.satellite}>
          <TileLayer
            attribution="Tiles &copy; Esri"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        </LayersControl.BaseLayer>
      </LayersControl>
      <LayersTitle title={t.map.layers} />
      <MapLabel label={label ?? t.map.label} />
      <InvalidateOnResize />
      <FitBounds points={points} quietUntil={quietUntil} focus={focusRef} area={areaRef} />
      <ShowArea area={viewArea} quietRef={quietUntil} />
      <FocusOn focus={focus} quietRef={quietUntil} />
      {onUserMove && <ViewportWatcher onUserMove={onUserMove} quietUntil={quietUntil} />}
      {userLocation && (
        <CircleMarker
          center={[userLocation.lat, userLocation.lng]}
          radius={9}
          pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#0b5cad', fillOpacity: 1 }}
        >
          <Tooltip permanent direction="top" offset={[0, -8]}>
            {t.map.youAreHere}
          </Tooltip>
        </CircleMarker>
      )}
      <MarkerClusterGroup chunkedLoading>
        {located.map((p) => (
          <Marker
            key={p.id}
            position={[p.lat, p.lng]}
            icon={defaultIcon}
            alt={p.name}
            title={p.name}
            eventHandlers={{ mouseover: () => setHovered(p.id), mouseout: () => setHovered(null) }}
          >
            <Popup>
              <strong>{p.name}</strong>
              <br />
              {p.address}
              <br />
              {t.map.type}: {typeName(t, p.propertyType)}
              <br />
              {t.map.units}: {p.units}
              <br />
              <PropertyLink id={p.id}>{t.map.details}</PropertyLink>
            </Popup>
          </Marker>
        ))}
      </MarkerClusterGroup>
      {highlight && <Highlights focus={focus} byId={byId} />}
    </MapContainer>
  )
}
