import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { HowToApply } from './components/HowToApply'
import { SiteFooter } from './components/SiteFooter'
import { parseBackup } from './data/backup'
import { InfoPage } from './pages/InfoPage'

// Visitors are told "website", not "app", "application", "tool" or "site". The one place "app" belongs is the note about
// adding the website to the home screen, where it says it opens "like an app".
const WRONG = /\b(app|application|tool|site)\b/i

function textOf(ui: React.ReactElement) {
  const { container } = render(<MemoryRouter>{ui}</MemoryRouter>)
  return container.textContent ?? ''
}

describe('wording: website', () => {
  it('the Info page says "website" and never "app", "application", "tool" or "site" (except opening "like an app")', () => {
    const text = textOf(<InfoPage />)
    expect(text).toContain('This website is not affiliated with or endorsed by the City of Chicago')
    expect(text).toContain('The data displayed on this website')
    expect(text).toContain('This website is not run by the City of Chicago.')
    expect(text.replace('so it opens like an app', '')).not.toMatch(WRONG)
  })

  it('says how to add the website to the home screen, including the iPhone caveat about separate saved data', () => {
    const text = textOf(<InfoPage />)
    expect(text).toContain('Add it to your home screen')
    expect(text).toContain('Add to Home Screen')
    expect(text).toMatch(/home-screen version keeps its\s+own saved favorites and notes/)
  })

  it('How to apply says "website"', () => {
    const text = textOf(<HowToApply />)
    expect(text).toContain('This website is not affiliated with the City of Chicago.')
    expect(text).not.toMatch(WRONG)
  })

  it('the backup error says "website"', () => {
    expect(() => parseBackup(JSON.stringify({ app: 'chicago-affordable-housing', version: 2, favorites: [], notes: [] }))).toThrow(
      'a newer version of this website',
    )
  })

  it('the footer has no "app" either', () => {
    expect(textOf(<SiteFooter />)).not.toMatch(WRONG)
  })
})
