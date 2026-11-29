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
// jsdom does not implement scrolling the window; individual tests that care replace this with a spy.
window.scrollTo = (() => {}) as typeof window.scrollTo
