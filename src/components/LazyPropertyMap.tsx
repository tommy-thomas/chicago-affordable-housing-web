import { Component, lazy, Suspense, type ComponentProps, type ReactNode } from 'react'

// The map and its library are the biggest part of the app, and pages without a map (Favorites, Info, the phone list)
// never need them, so they load only when a map is about to be shown.
const PropertyMap = lazy(() => import('./PropertyMap').then((m) => ({ default: m.PropertyMap })))

type MapProps = ComponentProps<typeof PropertyMap>

class MapErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="map-message" role="alert">
          The map could not load. Check your connection and reload the page. The list still works.
        </div>
      )
    }
    return this.props.children
  }
}

/** The map, loaded on demand. While it loads, a message holds its place so the page does not jump. */
export function LazyPropertyMap(props: MapProps) {
  return (
    <MapErrorBoundary>
      <Suspense
        fallback={
          <div className="map-message" role="status">
            Loading map…
          </div>
        }
      >
        <PropertyMap {...props} />
      </Suspense>
    </MapErrorBoundary>
  )
}
