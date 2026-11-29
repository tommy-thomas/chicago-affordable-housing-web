// Remembers which link opened a property's details, so focus can go back to it when the details close.
// Held in memory only.
let opener: { id: string; el: HTMLElement } | null = null

export function rememberOpener(id: string, el: HTMLElement) {
  opener = { id, el }
}

/** The element that opened this property, if it is still on the page. Forgets it either way. */
export function takeOpener(id: string): HTMLElement | null {
  const found = opener
  opener = null
  return found && found.id === id && found.el.isConnected ? found.el : null
}
