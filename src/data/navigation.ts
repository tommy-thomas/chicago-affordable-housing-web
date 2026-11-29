import type { NavigationType } from 'react-router-dom'

/**
 * Whether a screen change should start the new screen at the top of the page.
 *
 * The page keeps its scroll position when the screen changes, so opening a property from deep in a long list would
 * otherwise land partway down the property page. The one exception is going Back to the list: it restores the
 * position the person left it at.
 */
export function shouldScrollToTop(navigationType: NavigationType, pathname: string): boolean {
  return !(navigationType === 'POP' && screenOf(pathname) === '/')
}

/**
 * Which screen a path belongs to. A property's details open over the map and list, so they are part of the same
 * screen: opening or closing them must not scroll the page or move focus away.
 */
export function screenOf(pathname: string): string {
  return pathname.startsWith('/property/') ? '/' : pathname
}
