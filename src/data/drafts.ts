// Unsaved note text is kept per property so it survives navigating away and back.
const key = (propertyId: string) => `cah:note-draft:${propertyId}`

export function readDraft(propertyId: string): string {
  try {
    return localStorage.getItem(key(propertyId)) ?? ''
  } catch {
    return ''
  }
}

export function writeDraft(propertyId: string, text: string) {
  try {
    if (text) localStorage.setItem(key(propertyId), text)
    else localStorage.removeItem(key(propertyId))
  } catch {
    // Storage may be unavailable (private mode, quota); the draft just won't persist.
  }
}
