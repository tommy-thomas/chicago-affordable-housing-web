import { NavigationType } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { shouldScrollToTop } from './navigation'

describe('shouldScrollToTop', () => {
  it('starts a new screen at the top when the person follows a link', () => {
    expect(shouldScrollToTop(NavigationType.Push, '/')).toBe(true)
    expect(shouldScrollToTop(NavigationType.Push, '/property/abc')).toBe(true)
    expect(shouldScrollToTop(NavigationType.Push, '/favorites')).toBe(true)
  })

  it('leaves the list to restore its own position when going Back to it', () => {
    expect(shouldScrollToTop(NavigationType.Pop, '/')).toBe(false)
  })

  it('still starts other screens at the top on Back or Forward, since they have no position to restore', () => {
    expect(shouldScrollToTop(NavigationType.Pop, '/property/abc')).toBe(true)
    expect(shouldScrollToTop(NavigationType.Pop, '/favorites')).toBe(true)
    expect(shouldScrollToTop(NavigationType.Pop, '/info')).toBe(true)
  })

  it('starts at the top when a screen replaces the current one', () => {
    expect(shouldScrollToTop(NavigationType.Replace, '/')).toBe(true)
  })
})
