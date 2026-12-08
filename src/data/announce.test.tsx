import { act, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Announcer } from '../components/Announcer'
import { announce, resetAnnouncement } from './announce'
import { en } from '../i18n/en'
import { es } from '../i18n/es'
import { sortAnnouncement } from './tableSort'

afterEach(() => act(() => resetAnnouncement()))
const spoken = () => document.querySelector('[data-announcer]')?.textContent

describe('Announcer', () => {
  it('is a polite live region, always on the page, hidden from sight', () => {
    render(<Announcer />)
    const region = document.querySelector('[data-announcer]') as HTMLElement
    expect(region).toHaveAttribute('role', 'status')
    expect(region).toHaveAttribute('aria-live', 'polite')
    expect(region).toHaveAttribute('aria-atomic', 'true')
    expect(region).toHaveClass('sr-only')
    expect(spoken()).toBe('')
  })

  it('speaks what it is told, and speaks the same words again when told twice', async () => {
    render(<Announcer />)
    act(() => announce('Added a place to favorites.'))
    await waitFor(() => expect(spoken()).toBe('Added a place to favorites.'))
    act(() => announce('Added a place to favorites.'))
    // It is cleared first so the screen reader sees a change, then set again.
    expect(spoken()).toBe('')
    await waitFor(() => expect(spoken()).toBe('Added a place to favorites.'))
  })
})

describe('sort announcement', () => {
  it('says the column and the direction', () => {
    expect(sortAnnouncement({ column: 'units', dir: 'desc' }, en)).toBe('Sorted by Units, descending.')
    expect(sortAnnouncement({ column: 'community', dir: 'asc' }, en)).toBe('Sorted by Community area, ascending.')
    expect(sortAnnouncement({ column: 'units', dir: 'desc' }, es)).toBe('Ordenado por Unidades, de forma descendente.')
    expect(sortAnnouncement({ column: 'name', dir: 'asc' }, es)).toBe('Ordenado por Nombre, de forma ascendente.')
  })
  it('has a label for every column', () => {
    expect(Object.keys(en.columns).sort()).toEqual(['address', 'community', 'distance', 'name', 'type', 'units'])
  })
})
