import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CallLink } from './CallLink'
import { PhoneLink } from './PhoneLink'

describe('CallLink', () => {
  it('is a tel link whose name starts with its visible word "Call"', () => {
    render(<CallLink name="Hairpin Lofts" phone="773-292-6360" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', 'tel:+17732926360')
    expect(link).toHaveTextContent('Call')
    expect(link.getAttribute('aria-label')?.startsWith('Call')).toBe(true)
    expect(link).toHaveAccessibleName('Call Hairpin Lofts at (773) 292-6360')
    expect(link).toHaveAttribute('title', '(773) 292-6360')
  })

  it('names the extension but dials only the main number', () => {
    render(<CallLink name="Some Apts." phone="224-470-6824, ext. 2" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', 'tel:+12244706824')
    expect(link).toHaveAccessibleName('Call Some Apts. at (224) 470-6824, extension 2')
  })

  it.each(['', 'n/a'])('renders nothing for %j', (phone) => {
    const { container } = render(<CallLink name="X" phone={phone} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('PhoneLink', () => {
  it('shows a readable, tappable number', () => {
    render(<PhoneLink phone="773-292-6360" />)
    expect(screen.getByRole('link', { name: '(773) 292-6360' })).toHaveAttribute('href', 'tel:+17732926360')
  })

  it('shows the extension as text beside the link, not inside it', () => {
    render(<PhoneLink phone="773-281-0701, ext. 1014" />)
    const link = screen.getByRole('link', { name: '(773) 281-0701' })
    expect(link).toHaveAttribute('href', 'tel:+17732810701')
    expect(screen.getByText(/ext\. 1014/)).toBeInTheDocument()
  })

  it('falls back to the raw text, or a dash, when it is not a normal number', () => {
    const { rerender } = render(<PhoneLink phone="ask at the office" />)
    expect(screen.getByText('ask at the office')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    rerender(<PhoneLink phone="" />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})
