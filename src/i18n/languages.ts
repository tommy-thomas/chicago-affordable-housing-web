/** The languages the website is written in. Adding one means a new message file and one more entry here. */
export type Language = 'en' | 'es'

export const LANGUAGES: readonly Language[] = ['en', 'es']

/** Each language's name in that language, so a person can find theirs whatever the page is showing. */
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', es: 'Español' }

export const LANGUAGE_KEY = 'chicago-housing-finder:language'

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value)
}

/**
 * Which language to open in. A choice the person made before wins; otherwise the browser's first language decides
 * (Spanish for "es" and "es-MX" and so on, English for everything else, including no preference at all).
 */
export function pickLanguage(stored: string | null, preferred: readonly string[]): Language {
  if (isLanguage(stored)) return stored
  const first = (preferred[0] ?? '').toLowerCase()
  return first === 'es' || first.startsWith('es-') ? 'es' : 'en'
}

/** The saved choice, or null. Blocked or broken storage must never stop the website from opening. */
export function readStoredLanguage(): string | null {
  try {
    return localStorage.getItem(LANGUAGE_KEY)
  } catch {
    return null
  }
}

export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(LANGUAGE_KEY, language)
  } catch {
    // The choice still holds for this visit.
  }
}

export function initialLanguage(): Language {
  const preferred = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language ?? '']
  return pickLanguage(readStoredLanguage(), preferred)
}

/** The locale used to format dates and numbers. */
export function localeOf(language: Language): string {
  return language === 'es' ? 'es-US' : 'en-US'
}
