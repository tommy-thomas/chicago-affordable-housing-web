import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LazyPropertyMap } from './LazyPropertyMap'

vi.mock('./PropertyMap', () => ({
  PropertyMap: ({ label }: { label?: string }) => <div role="region" aria-label={label ?? 'the map'} />,
}))

describe('LazyPropertyMap', () => {
  it('holds the place with a loading message, then shows the map', async () => {
    render(<LazyPropertyMap properties={[]} label="Test map" />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading map…')
    expect(await screen.findByRole('region', { name: 'Test map' })).toBeInTheDocument()
    expect(screen.queryByText('Loading map…')).toBeNull()
  })
})
