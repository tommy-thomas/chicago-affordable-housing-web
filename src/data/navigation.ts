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

/**
 * Where closing a property's details goes. If they were opened from another screen (such as Favorites) the person goes
 * back there. Otherwise they go to the list, with the same search and filters, replacing the entry so Back does not
 * step through closed details.
 */
export function detailsCloseTarget(origin: string | undefined, search: string): 'back' | { pathname: string; search: string } {
  return origin && origin !== '/' ? 'back' : { pathname: '/', search }
}
