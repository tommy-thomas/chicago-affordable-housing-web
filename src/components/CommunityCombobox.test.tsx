import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { CommunityCombobox } from './CommunityCombobox'

const AREAS = ['Avalon Park', 'Avondale', 'Logan Square', 'Loop', 'Near West Side']

function Harness({ initial = [] as string[] }) {
  const [selected, setSelected] = useState(initial)
  return <CommunityCombobox communities={AREAS} selected={selected} onChange={setSelected} />
}

describe('CommunityCombobox', () => {
  it('has an accessible name and combobox role', () => {
    render(<Harness />)
    expect(screen.getByRole('combobox', { name: 'Community' })).toBeInTheDocument()
  })

  it('filters options as you type', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByRole('combobox'), 'lo')
    const options = screen.getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(expect.arrayContaining(['Loop', 'Logan Square']))
    expect(options.some((t) => t?.includes('Avondale'))).toBe(false)
  })

  it('shows an empty message when nothing matches', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByRole('combobox'), 'zzz')
    expect(screen.getByText('No matching communities')).toBeInTheDocument()
  })

  it('selects several communities with the keyboard and shows removable chips', async () => {
    render(<Harness />)
    const input = screen.getByRole('combobox')
    await userEvent.type(input, 'loop{Enter}')
    await userEvent.type(input, 'avon{Enter}')
    const chips = screen.getByRole('list', { name: 'Selected communities' })
    expect(chips).toHaveTextContent('Loop')
    expect(chips).toHaveTextContent('Avondale')
  })

  it('removes a community from its chip', async () => {
    render(<Harness initial={['Loop', 'Avondale']} />)
    await userEvent.click(screen.getByRole('button', { name: 'Remove Loop' }))
    expect(screen.queryByRole('button', { name: 'Remove Loop' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Avondale' })).toBeInTheDocument()
  })

  it('lists word-start matches before mid-word matches', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByRole('combobox'), 'lo')
    const options = screen.getAllByRole('option').map((o) => o.textContent)
    expect(options.at(-1)).toContain('Avalon Park')
    expect(options.slice(0, 2).join(' ')).toMatch(/Logan Square.*Loop|Loop.*Logan Square/)
  })
})
