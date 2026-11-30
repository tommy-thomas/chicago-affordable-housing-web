/**
 * Registers the service worker (public/sw.js) once the page has loaded, so it never competes with the first visit.
 * Only in the real site: during development a service worker would keep serving old files.
 */
export function registerServiceWorker(enabled: boolean = import.meta.env.PROD): void {
  if (!enabled || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Not being able to install it just means no offline copy; the app works the same.
    })
  })
}
