import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HowToApply } from './HowToApply'

describe('HowToApply', () => {
  it('is a labeled section with ordered steps', () => {
    render(<HowToApply />)
    const region = screen.getByRole('region', { name: 'How to apply' })
    expect(region).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(3)
  })

  it('links to the statewide helpline by site and phone', () => {
    render(<HowToApply />)
    expect(screen.getByRole('link', { name: 'ilhousingsearch.org' })).toHaveAttribute('href', 'https://www.ilhousingsearch.org/')
    expect(screen.getByRole('link', { name: '(877) 428-8844' })).toHaveAttribute('href', 'tel:+18774288844')
  })

  it('can render at a lower heading level and states it is not affiliated', () => {
    render(<HowToApply headingLevel={3} />)
    expect(screen.getByRole('heading', { level: 3, name: 'How to apply' })).toBeInTheDocument()
    expect(screen.getByText(/not affiliated with the City of Chicago/)).toBeInTheDocument()
  })
})
