import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate, type InitialEntry } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { rememberOpener, takeOpener } from './propertyOpener'
import { useDetails } from './useDetails'

function Where() {
  const { pathname, search } = useLocation()
  return <output data-testid="where">{pathname + search}</output>
}

// A page with two rows and a Close button, standing in for the Explore page.
function Harness() {
  const { openId, closeDetails } = useDetails()
  const navigate = useNavigate()
  return (
    <>
      <Where />
      <output data-testid="open">{openId ?? 'none'}</output>
      <ul>
        {['a', 'b'].map((id) => (
          <li key={id} data-property-id={id}>
            <a className="property-link" href={`#${id}`}>
              row {id}
            </a>
          </li>
        ))}
      </ul>
      <button type="button" onClick={closeDetails}>
        close
      </button>
      <button type="button" id="elsewhere">
        elsewhere
      </button>
      <button type="button" onClick={() => navigate(-1)}>
        back
      </button>
      <button type="button" onClick={() => navigate('/property/b')}>
        to b
      </button>
    </>
  )
}

const show = (entries: InitialEntry[], index?: number) =>
  render(
    <MemoryRouter initialEntries={entries} initialIndex={index}>
      <Harness />
    </MemoryRouter>,
  )
const where = () => screen.getByTestId('where').textContent
const open = () => screen.getByTestId('open').textContent

afterEach(() => {
  takeOpener('a')
  takeOpener('b')
})

describe('useDetails', () => {
  it('reads the open property from the address', () => {
    show(['/property/a'])
    expect(open()).toBe('a')
  })
  it('has none open on the list', () => {
    show(['/?q=x'])
    expect(open()).toBe('none')
  })

  it('closes to the list with the same search and filters', async () => {
    show(['/property/a?q=x&sort=units'])
    await userEvent.click(screen.getByRole('button', { name: 'close' }))
    expect(where()).toBe('/?q=x&sort=units')
    expect(open()).toBe('none')
  })

  it('goes back to where the details were opened from, such as Favorites', async () => {
    show(['/favorites', { pathname: '/property/a', state: { origin: '/favorites' } }], 1)
    await userEvent.click(screen.getByRole('button', { name: 'close' }))
    expect(where()).toBe('/favorites')
  })

  it('goes back to whatever screen opened the details, not a fixed one', async () => {
    show(['/info', { pathname: '/property/a', state: { origin: '/info' } }], 1)
    await userEvent.click(screen.getByRole('button', { name: 'close' }))
    expect(where()).toBe('/info')
  })

  it('replaces the entry rather than adding one, so Back does not step through closed details', async () => {
    show(['/?q=start', '/property/a?q=start'], 1)
    await userEvent.click(screen.getByRole('button', { name: 'close' }))
    expect(where()).toBe('/?q=start')
    // Back goes to the entry before the property, not to the closed property again.
    await userEvent.click(screen.getByRole('button', { name: 'back' }))
    expect(where()).toBe('/?q=start')
    expect(open()).toBe('none')
  })
})

describe('useDetails and focus', () => {
  it('returns focus to the link that opened the details', async () => {
    show(['/property/a'])
    rememberOpener('a', document.getElementById('elsewhere') as HTMLElement)
    await userEvent.click(screen.getByRole('button', { name: 'close' }))
    expect(screen.getByRole('button', { name: 'elsewhere' })).toHaveFocus()
  })

  it('falls back to that property\'s row when the link is gone', async () => {
    show(['/property/b'])
    const gone = document.createElement('button')
    rememberOpener('b', gone)
    await userEvent.click(screen.getByRole('button', { name: 'close' }))
    expect(screen.getByRole('link', { name: 'row b' })).toHaveFocus()
  })

  it('ignores an opener that was for a different property', async () => {
    show(['/property/a'])
    rememberOpener('b', document.getElementById('elsewhere') as HTMLElement)
    await userEvent.click(screen.getByRole('button', { name: 'close' }))
    expect(screen.getByRole('link', { name: 'row a' })).toHaveFocus()
  })

  it('does not move focus when no details were open', () => {
    show(['/?q=x'])
    expect(document.body).toHaveFocus()
  })

  it('does not move focus when one property gives way to another', async () => {
    show(['/property/a'])
    const toB = screen.getByRole('button', { name: 'to b' })
    await userEvent.click(toB)
    expect(open()).toBe('b')
    expect(toB).toHaveFocus()
  })
})
