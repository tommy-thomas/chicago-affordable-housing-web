import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { LanguageContext } from './languageContext'
import { initialLanguage, saveLanguage, type Language } from './languages'
import { MESSAGES } from './messages'

/** Holds the chosen language, remembers it in the browser, and tells the browser and screen readers what language the page is in. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setChosen] = useState<Language>(initialLanguage)

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const setLanguage = useCallback((next: Language) => {
    setChosen(next)
    saveLanguage(next)
  }, [])

  const value = useMemo(() => ({ language, setLanguage, t: MESSAGES[language] }), [language, setLanguage])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
