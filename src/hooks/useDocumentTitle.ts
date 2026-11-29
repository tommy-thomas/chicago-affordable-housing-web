import { useEffect } from 'react'

const SITE = 'Chicago Affordable Housing'

/** Gives each screen its own title so screen reader and browser-tab users can tell pages apart. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : SITE
  }, [title])
}
