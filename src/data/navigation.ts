import type { NavigationType } from 'react-router-dom'

/**
 * Whether a screen change should start the new screen at the top of the page.
 *
 * The page keeps its scroll position when the screen changes, so opening a property from deep in a long list would
 * otherwise land partway down the property page. The one exception is going Back to the list: it restores the
 * position the person left it at.
 */
export function shouldScrollToTop(navigationType: NavigationType, pathname: string): boolean {
  return !(navigationType === 'POP' && pathname === '/')
}
