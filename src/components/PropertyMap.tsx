import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { LayersControl, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import { Link } from 'react-router-dom'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'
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
    // Wait until the container has been laid out; fitting a zero-size map picks the max zoom.
    const observer = new ResizeObserver(() => {
      if (el.clientHeight === 0 || el.clientWidth === 0) return
      map.invalidateSize()
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 })
      observer.disconnect()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [map, points])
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

export function PropertyMap({ properties }: { properties: Property[] }) {
  const located = useMemo(
    () => properties.filter((p): p is Property & { lat: number; lng: number } => p.lat !== null && p.lng !== null),
    [properties],
  )
  const points = useMemo(() => located.map((p) => [p.lat, p.lng] as [number, number]), [located])

  return (
    <MapContainer center={CHICAGO} zoom={11} className="map" scrollWheelZoom aria-label="Map of properties">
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
      <InvalidateOnResize />
      <FitBounds points={points} />
      <MarkerClusterGroup chunkedLoading>
        {located.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={defaultIcon}>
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
