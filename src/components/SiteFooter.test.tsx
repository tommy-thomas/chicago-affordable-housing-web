import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { resetDataDate, saveDataDate } from '../data/dataDate'
import { SiteFooter } from './SiteFooter'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const show = (inert = false) =>
  render(
    <MemoryRouter>
      <SiteFooter inert={inert} />
    </MemoryRouter>,
  )

afterEach(() => act(() => resetDataDate()))

describe('SiteFooter data date', () => {
  it('says when the City data last changed, once known', () => {
    show()
    expect(screen.getByRole('contentinfo')).not.toHaveTextContent(/last updated/i)
    act(() => saveDataDate('Mon, 02 Jun 2025 23:08:38 GMT'))
    expect(screen.getByRole('contentinfo')).toHaveTextContent('City data last updated June 2, 2025.')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Not affiliated with the City of Chicago.')
  })
  it('reads cleanly when no date is known', () => {
    show()
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Data from the City of Chicago Data Portal. Not affiliated with the City of Chicago.')
  })
})

describe('SiteFooter', () => {
  it('is the page footer landmark with a copyright line', () => {
    show()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(`© ${new Date().getFullYear()} Chicago Affordable Housing`.replace(/^/, ''))
  })
  it('links to feedback in a new tab, safely, and says so', () => {
    show()
    const link = screen.getByRole('link', { name: /send feedback/i })
    expect(link).toHaveAccessibleName('Send feedback (opens in a new tab)')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link.getAttribute('href')).toContain('/issues/new')
  })
  it('links to the information page', () => {
    show()
    expect(screen.getByRole('link', { name: 'About this data' })).toHaveAttribute('href', '/info')
  })
  it('can be made inert', () => {
    show(true)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('inert')
  })
  it('puts no email address in the source', () => {
    const dir = resolve(import.meta.dirname, '..')
    const files = ['components/SiteFooter.tsx', 'data/site.ts', 'data/feedback.ts', 'pages/InfoPage.tsx']
    for (const f of files) expect(readFileSync(resolve(dir, f), 'utf8')).not.toMatch(/mailto:|\w@\w+\.\w+/)
    expect(readdirSync(dir).length).toBeGreaterThan(0)
  })
})
