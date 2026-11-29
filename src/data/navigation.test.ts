import { NavigationType } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { screenOf, shouldScrollToTop } from './navigation'

describe('shouldScrollToTop', () => {
  it('starts a new screen at the top when the person follows a link', () => {
    expect(shouldScrollToTop(NavigationType.Push, '/')).toBe(true)
    expect(shouldScrollToTop(NavigationType.Push, '/property/abc')).toBe(true)
    expect(shouldScrollToTop(NavigationType.Push, '/favorites')).toBe(true)
  })

  it('leaves the list to restore its own position when going Back to it', () => {
    expect(shouldScrollToTop(NavigationType.Pop, '/')).toBe(false)
  })

  it('treats Back to a property\'s details as Back to the list, since they open over it', () => {
    expect(shouldScrollToTop(NavigationType.Pop, '/property/abc')).toBe(false)
  })

  it('still starts other screens at the top on Back or Forward, since they have no position to restore', () => {
    expect(shouldScrollToTop(NavigationType.Pop, '/favorites')).toBe(true)
    expect(shouldScrollToTop(NavigationType.Pop, '/info')).toBe(true)
  })

  it('starts at the top when a screen replaces the current one', () => {
    expect(shouldScrollToTop(NavigationType.Replace, '/')).toBe(true)
  })
})

describe('screenOf', () => {
  it('puts the list and a property\'s details on the same screen, since the details open over the list', () => {
    expect(screenOf('/')).toBe('/')
    expect(screenOf('/property/abc')).toBe('/')
    expect(screenOf('/property/abc-1')).toBe('/')
  })

  it('keeps every other screen separate', () => {
    expect(screenOf('/favorites')).toBe('/favorites')
    expect(screenOf('/info')).toBe('/info')
    expect(screenOf('/nope')).toBe('/nope')
    expect(screenOf('/properties')).toBe('/properties')
  })
})
