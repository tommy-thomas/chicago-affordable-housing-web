import { createContext } from 'react'
import { en, type Messages } from './en'
import type { Language } from './languages'

export interface LanguageValue {
  language: Language
  setLanguage: (language: Language) => void
  /** The messages in the chosen language. */
  t: Messages
}

/** Without a provider (in tests, mostly) everything is in English and choosing does nothing. */
export const LanguageContext = createContext<LanguageValue>({ language: 'en', setLanguage: () => {}, t: en })
