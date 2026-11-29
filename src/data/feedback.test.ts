import { describe, expect, it } from 'vitest'
import { feedbackUrl, listingReportUrl } from './feedback'
import { copyrightYears } from './footer'
import { REPO_URL } from './site'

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
})
