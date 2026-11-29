import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Notes } from './Notes'

beforeEach(() => localStorage.clear())

describe('Notes', () => {
  it('restores an unsaved draft after leaving and coming back', async () => {
    const first = render(<Notes propertyId="p-draft" />)
    await userEvent.type(screen.getByLabelText('Add a note'), 'call on Monday')
    first.unmount()

    render(<Notes propertyId="p-draft" />)
    expect(screen.getByLabelText('Add a note')).toHaveValue('call on Monday')
    expect(screen.getByRole('status')).toHaveTextContent('Unsaved draft restored')
  })

  it('keeps drafts separate per property', async () => {
    const first = render(<Notes propertyId="a" />)
    await userEvent.type(screen.getByLabelText('Add a note'), 'only for a')
    first.unmount()
    render(<Notes propertyId="b" />)
    expect(screen.getByLabelText('Add a note')).toHaveValue('')
  })

  it('clears the draft once the note is saved and it persists', async () => {
    const first = render(<Notes propertyId="p-save" />)
    await userEvent.type(screen.getByLabelText('Add a note'), 'waitlist open')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('waitlist open')).toBeInTheDocument()
    expect(localStorage.getItem('cah:note-draft:p-save')).toBeNull()
    first.unmount()

    render(<Notes propertyId="p-save" />)
    expect(await screen.findByText('waitlist open')).toBeInTheDocument()
    expect(screen.getByLabelText('Add a note')).toHaveValue('')
  })
})
