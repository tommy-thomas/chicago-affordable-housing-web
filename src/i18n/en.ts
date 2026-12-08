/**
 * Everything the website says in English. Spanish (es.ts) must have exactly the same shape, so a message added here
 * and not there is a compile error. Messages that depend on a number or a name are functions.
 */
export const en = {
  site: {
    skipToMain: 'Skip to main content',
    primaryNav: 'Primary',
    footerNav: 'Footer',
    languageChanged: 'Language changed to English.',
  },
  nav: { explore: 'Explore', favorites: 'Favorites', info: 'Info' },
  notFound: {
    title: 'Page not found',
    body: 'We could not find that page. Try the map or your favorites using the links at the top.',
  },
  footer: {
    sendFeedback: 'Send feedback',
    feedbackTitle: 'Opens a public GitHub page where you can write to us',
    aboutData: 'About this data',
    note: (updated: string | null) =>
      `Data from the City of Chicago Data Portal.${updated ? ` City data last updated ${updated}.` : ''} Not affiliated with the City of Chicago.`,
  },
  titles: {
    explore: 'Find affordable housing',
    propertyNotFound: 'Property not found',
    favorites: 'Favorites',
    info: 'Information',
  },
}

export type Messages = typeof en
