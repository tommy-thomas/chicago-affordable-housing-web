import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TypeGlossary } from './TypeGlossary'

describe('TypeGlossary', () => {
  it('is collapsed by default and opens from its summary', async () => {
    const { container } = render(<TypeGlossary types={['ARO', 'Senior']} />)
    const details = container.querySelector('details') as HTMLDetailsElement
    expect(details.open).toBe(false)
    await userEvent.click(screen.getByText('What do these property types mean?'))
    expect(details.open).toBe(true)
  })

  it('explains each type it is given', () => {
    render(<TypeGlossary types={['ARO', 'SRO']} defaultOpen />)
    expect(screen.getByText('ARO')).toBeInTheDocument()
    expect(screen.getByText(/Affordable Requirements Ordinance/)).toBeInTheDocument()
    expect(screen.getByText(/Single-room occupancy/)).toBeInTheDocument()
  })

  it('uses a fallback for unknown types and always tells people to confirm', () => {
    render(<TypeGlossary types={['Mystery']} defaultOpen />)
    expect(screen.getByText(/not described further/)).toBeInTheDocument()
    expect(screen.getByText(/confirm eligibility and availability/)).toBeInTheDocument()
  })
})
