import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { CircleMarker, LayersControl, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import { Link } from 'react-router-dom'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'
import type { LatLng } from '../data/geo'
import type { Property } from '../types'

const defaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
})

const CHICAGO: [number, number] = [41.8781, -87.6298]

function FitBounds({ points }: { points: [number, number][] }) {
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
        map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15, animate: false })
        observer?.disconnect()
      })
      observer.observe(el)
    }, 120)
    return () => {
      clearTimeout(timer)
      observer?.disconnect()
    }
  }, [map, points])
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
  /** Properties must already be sorted nearest-first when this is set. */
  userLocation?: LatLng | null
}

export function PropertyMap({ properties, userLocation = null, label = 'Map of affordable housing properties' }: Props) {
  const located = useMemo(
    () => properties.filter((p): p is Property & { lat: number; lng: number } => p.lat !== null && p.lng !== null),
    [properties],
  )
  const points = useMemo(() => {
    const shown = userLocation ? located.slice(0, NEAREST_TO_SHOW) : located
    const list = shown.map((p) => [p.lat, p.lng] as [number, number])
    return userLocation ? [[userLocation.lat, userLocation.lng] as [number, number], ...list] : list
  }, [located, userLocation])

  return (
    <MapContainer center={CHICAGO} zoom={11} className="map" scrollWheelZoom>
      <LayersControl position="topright">
        <LayersControl.BaseLayer checked name="Street">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name="Satellite">
          <TileLayer
            attribution="Tiles &copy; Esri"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        </LayersControl.BaseLayer>
      </LayersControl>
      <MapLabel label={label} />
      <InvalidateOnResize />
      <FitBounds points={points} />
      {userLocation && (
        <CircleMarker
          center={[userLocation.lat, userLocation.lng]}
          radius={9}
          pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#0b5cad', fillOpacity: 1 }}
        >
          <Tooltip permanent direction="top" offset={[0, -8]}>
            You are here
          </Tooltip>
        </CircleMarker>
      )}
      <MarkerClusterGroup chunkedLoading>
        {located.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={defaultIcon} alt={p.name} title={p.name}>
            <Popup>
              <strong>{p.name}</strong>
              <br />
              {p.address}
              <br />
              Type: {p.propertyType}
              <br />
              Units: {p.units}
              <br />
              <Link to={`/property/${p.id}`}>Details</Link>
            </Popup>
          </Marker>
        ))}
      </MarkerClusterGroup>
    </MapContainer>
  )
}
