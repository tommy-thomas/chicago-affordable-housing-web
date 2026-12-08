import type { Messages } from './en'

/**
 * True once a fluent person has reviewed the Spanish wording that describes eligibility (see docs/spanish-review.md).
 * While it is false, every screen that shows that wording carries a notice saying so.
 */
export const REVIEWED = false

/** Everything the website says in Spanish. Formal ("usted"), plain words, "sitio web" for the website. */
export const es: Messages = {
  site: {
    skipToMain: 'Saltar al contenido principal',
    primaryNav: 'Principal',
    footerNav: 'Pie de página',
    languageChanged: 'Idioma cambiado a español.',
  },
  nav: { explore: 'Explorar', favorites: 'Favoritos', info: 'Información' },
  notFound: {
    title: 'Página no encontrada',
    body: 'No pudimos encontrar esa página. Use los enlaces de arriba para ir al mapa o a sus favoritos.',
  },
  footer: {
    sendFeedback: 'Enviar comentarios',
    feedbackTitle: 'Abre una página pública de GitHub donde puede escribirnos',
    aboutData: 'Acerca de estos datos',
    note: (updated) =>
      `Datos del Portal de Datos de la Ciudad de Chicago.${updated ? ` Datos de la Ciudad actualizados el ${updated}.` : ''} Sin afiliación con la Ciudad de Chicago.`,
  },
  titles: {
    explore: 'Encuentre vivienda asequible',
    propertyNotFound: 'Propiedad no encontrada',
    favorites: 'Favoritos',
    info: 'Información',
  },
}
