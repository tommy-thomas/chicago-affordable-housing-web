import { describe, expect, it } from 'vitest'
import { rememberOpener, takeOpener } from './propertyOpener'

const attached = () => {
  const el = document.createElement('a')
  document.body.appendChild(el)
  return el
}

describe('propertyOpener', () => {
  it('hands back the link that opened a property, once', () => {
    const el = attached()
    rememberOpener('a', el)
    expect(takeOpener('a')).toBe(el)
    expect(takeOpener('a')).toBeNull()
    el.remove()
  })

  it('does not return a link that opened a different property', () => {
    const el = attached()
    rememberOpener('a', el)
    expect(takeOpener('b')).toBeNull()
    el.remove()
  })

  it('does not return a link that is no longer on the page', () => {
    const el = attached()
    rememberOpener('a', el)
    el.remove()
    expect(takeOpener('a')).toBeNull()
  })

  it('remembers only the most recent opener', () => {
    const first = attached()
    const second = attached()
    rememberOpener('a', first)
    rememberOpener('a', second)
    expect(takeOpener('a')).toBe(second)
    first.remove()
    second.remove()
  })
})
