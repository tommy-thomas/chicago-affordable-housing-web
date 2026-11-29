import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TypeBadge } from './TypeBadge'

describe('TypeBadge', () => {
  it('shows the type in words, so color is never the only cue', () => {
    render(<TypeBadge type="Veterans" />)
    expect(screen.getByText('Veterans')).toHaveClass('badge', 'badge-veterans')
  })

  it('gives special-population types their own tone and general types a quiet one', () => {
    const { rerender } = render(<TypeBadge type="Senior" />)
    expect(screen.getByText('Senior')).toHaveClass('badge-senior')
    rerender(<TypeBadge type="Multifamily" />)
    expect(screen.getByText('Multifamily')).toHaveClass('badge-general')
    rerender(<TypeBadge type="ARO" />)
    expect(screen.getByText('ARO')).toHaveClass('badge-general')
  })

  it('falls back to the quiet tone for a type it does not know', () => {
    render(<TypeBadge type="Something New" />)
    expect(screen.getByText('Something New')).toHaveClass('badge-general')
  })
})
