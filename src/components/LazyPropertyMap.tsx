import { Component, lazy, Suspense, type ComponentProps, type ReactNode } from 'react'
import { useT } from '../i18n/useLanguage'

// The map and its library are the biggest part of the app, and pages without a map (Favorites, Info, the phone list)
// never need them, so they load only when a map is about to be shown.
const PropertyMap = lazy(() => import('./PropertyMap').then((m) => ({ default: m.PropertyMap })))

type MapProps = ComponentProps<typeof PropertyMap>

function MapFailed() {
  const t = useT()
  return (
    <div className="map-message" role="alert">
      {t.map.failed}
    </div>
  )
}

function MapLoading() {
  const t = useT()
  return (
    <div className="map-message" role="status">
      {t.map.loading}
    </div>
  )
}

class MapErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) {
      return <MapFailed />
    }
    return this.props.children
  }
}

/** The map, loaded on demand. While it loads, a message holds its place so the page does not jump. */
export function LazyPropertyMap(props: MapProps) {
  return (
    <MapErrorBoundary>
      <Suspense
        fallback={<MapLoading />}
      >
        <PropertyMap {...props} />
      </Suspense>
    </MapErrorBoundary>
  )
}
