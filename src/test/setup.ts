import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'

// jsdom lacks these browser APIs that Headless UI relies on.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver
Element.prototype.scrollIntoView ??= () => {}
