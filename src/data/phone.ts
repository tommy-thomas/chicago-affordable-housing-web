export interface Phone {
  /** International form for a tel: link, for example +17732926360. */
  tel: string
  /** For people to read, for example (773) 292-6360. */
  display: string
  /** Kept separately: a phone link cannot dial an extension reliably. */
  extension?: string
}

const EXTENSION = /(?:ext\.?|extension|x)\s*(\d{1,6})\s*$/i

/**
 * Reads the portal's free-text phone numbers, such as "773-292-6360" or "224-470-6824, ext. 2".
 * Returns null when there is no usable 10-digit number.
 */
export function parsePhone(raw: string): Phone | null {
  const text = raw.trim()
  if (!text) return null
  const ext = EXTENSION.exec(text)
  const main = ext ? text.slice(0, ext.index) : text
  let digits = main.replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1)
  if (digits.length !== 10) return null
  return {
    tel: `+1${digits}`,
    display: `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`,
    extension: ext?.[1],
  }
}

/** The number as people read it, with its extension if it has one. `extension` says it in the reader's language. */
export function describePhone(phone: Phone, extension: (n: string) => string = (n) => `extension ${n}`): string {
  return phone.extension ? `${phone.display}, ${extension(phone.extension)}` : phone.display
}
