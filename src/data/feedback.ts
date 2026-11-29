import { REPO_URL, SITE_URL } from './site'

const NEW_ISSUE = `${REPO_URL}/issues/new`

function issueUrl(title: string, body: string): string {
  const params = new URLSearchParams({ title, body })
  return `${NEW_ISSUE}?${params.toString()}`
}

/**
 * A link that opens a new GitHub issue for general feedback. Feedback there is public, so the pre-filled text asks
 * people not to include personal details, and nothing about the visitor is added to it.
 */
export function feedbackUrl(): string {
  return issueUrl(
    '',
    ['What would you like to tell us?', '', '', '(This is public. Please do not include personal details.)'].join('\n'),
  )
}

interface ListingRef {
  id: string
  name: string
  address: string
}

/** A link that opens a new GitHub issue about one listing, with that listing's details filled in. */
export function listingReportUrl(p: ListingRef): string {
  return issueUrl(
    `Problem with listing: ${p.name}`,
    [
      `Property: ${p.name}`,
      `Address: ${p.address}`,
      `Link: ${SITE_URL}/#/property/${p.id}`,
      '',
      'What is wrong or missing?',
      '',
      '',
      '(This is public. Please do not include personal details.)',
    ].join('\n'),
  )
}
