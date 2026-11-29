import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LazyPropertyMap } from './LazyPropertyMap'

// Simulates the map's code failing to download (for example, offline just after a new version went live).
vi.mock('./PropertyMap', () => {
  throw new Error('Failed to fetch dynamically imported module')
})

describe('LazyPropertyMap when the map cannot load', () => {
  it('says so in plain words, and does not take the page down', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      render(
        <>
          <p>The list is still here</p>
          <LazyPropertyMap properties={[]} />
        </>,
      )
      expect(await screen.findByRole('alert')).toHaveTextContent(/map could not load/i)
      expect(screen.getByText('The list is still here')).toBeInTheDocument()
    } finally {
      quiet.mockRestore()
    }
  })
})
