import { announce } from '../data/announce'
import { LANGUAGE_NAMES, type Language } from '../i18n/languages'
import { MESSAGES } from '../i18n/messages'
import { useLanguage } from '../i18n/useLanguage'

/**
 * Always visible in the header: a button named for the OTHER language, in that language ("Español" on the English page).
 * Its own `lang` makes a screen reader pronounce it properly.
 */
export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage()
  const other: Language = language === 'en' ? 'es' : 'en'
  return (
    <button
      type="button"
      className="language-switch"
      lang={other}
      onClick={() => {
        setLanguage(other)
        // The button's own name changes, but a focused button is not reliably re-read, so say what happened.
        announce(MESSAGES[other].site.languageChanged)
      }}
    >
      {LANGUAGE_NAMES[other]}
    </button>
  )
}
