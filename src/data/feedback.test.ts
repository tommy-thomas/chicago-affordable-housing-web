import { describe, expect, it } from 'vitest'
import { feedbackUrl, listingReportUrl } from './feedback'
import { copyrightYears } from './footer'
import { REPO_URL, SITE_URL } from './site'

describe('copyrightYears', () => {
  it('is one year in the first year, then a range', () => {
    expect(copyrightYears(new Date(2026, 5, 1), 2026)).toBe('2026')
    expect(copyrightYears(new Date(2028, 0, 1), 2026)).toBe('2026–2028')
  })
})

describe('feedback links', () => {
  it('opens a new issue in the repository', () => {
    expect(feedbackUrl().startsWith(`${REPO_URL}/issues/new?`)).toBe(true)
  })
  it('fills in the listing name, address and link, encoded', () => {
    const url = new URL(listingReportUrl({ id: 'abc', name: 'Café & Co #1', address: '1 N State St' }))
    expect(url.searchParams.get('title')).toContain('Café & Co #1')
    const body = url.searchParams.get('body') ?? ''
    expect(body).toContain('1 N State St')
    expect(body).toContain('#/property/abc')
  })
  it('links to the property on the live website address, in a form that opens it', () => {
    const body = new URL(listingReportUrl({ id: 'abc', name: 'A', address: 'B' })).searchParams.get('body') ?? ''
    expect(SITE_URL).toBe('https://chicagohousingfinder.org')
    expect(SITE_URL.endsWith('/')).toBe(false)
    expect(body).toContain('Link: https://chicagohousingfinder.org/#/property/abc')
    expect(body).not.toContain('web.app')
  })
})
