import { useContext } from 'react'
import { LanguageContext } from './languageContext'

export function useLanguage() {
  return useContext(LanguageContext)
}

/** The messages in the chosen language: `const t = useT()`, then `t.nav.explore`. */
export function useT() {
  return useContext(LanguageContext).t
}
