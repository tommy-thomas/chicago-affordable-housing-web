import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addNote, saveTracking, setFavorite } from './db'
import { checkPersistence, requestPersistence, resetPersistence, usePersistence } from './persist'

const original = Object.getOwnPropertyDescriptor(navigator, 'storage')
let persisted: boolean
let persist: ReturnType<typeof vi.fn>

function fakeStorage(grant: boolean, already = false) {
  persisted = already
  persist = vi.fn(async () => {
    persisted = grant
    return grant
  })
  Object.defineProperty(navigator, 'storage', { configurable: true, value: { persisted: async () => persisted, persist } })
}

beforeEach(() => resetPersistence())
afterEach(() => {
  if (original) Object.defineProperty(navigator, 'storage', original)
  else Reflect.deleteProperty(navigator, 'storage')
})

describe('persistent storage', () => {
  it('asks the browser to keep the data, and says so when it agrees', async () => {
    fakeStorage(true)
    const { result } = renderHook(() => usePersistence())
    await act(() => requestPersistence())
    expect(persist).toHaveBeenCalledTimes(1)
    expect(result.current).toBe('kept')
  })

  it('says the data is at risk when the browser declines', async () => {
    fakeStorage(false)
    const { result } = renderHook(() => usePersistence())
    await act(() => requestPersistence())
    expect(result.current).toBe('at-risk')
  })

  it('does not ask again once asked, or when already kept', async () => {
    fakeStorage(false)
    await requestPersistence()
    await requestPersistence()
    expect(persist).toHaveBeenCalledTimes(1)
    resetPersistence()
    fakeStorage(true, true)
    await requestPersistence()
    expect(persist).not.toHaveBeenCalled()
  })

  it('copes with a browser that has no such feature', async () => {
    Reflect.deleteProperty(navigator, 'storage')
    const { result } = renderHook(() => usePersistence())
    await act(() => requestPersistence())
    expect(result.current).toBe('unsupported')
  })

  it('copes with a browser that throws', async () => {
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { persisted: async () => false, persist: async () => { throw new Error('no') } },
    })
    await expect(requestPersistence()).resolves.toBeUndefined()
  })

  it('checks the current answer without asking', async () => {
    fakeStorage(true, false)
    await checkPersistence()
    expect(persist).not.toHaveBeenCalled()
    const { result } = renderHook(() => usePersistence())
    await waitFor(() => expect(result.current).toBe('at-risk'))
  })
})

describe('saving asks for it', () => {
  it('when a favorite is added, a note is written or progress is saved, but not when a favorite is removed', async () => {
    fakeStorage(true)
    await setFavorite('persist-a', true)
    await waitFor(() => expect(persist).toHaveBeenCalledTimes(1))
    resetPersistence()
    fakeStorage(true)
    await setFavorite('persist-a', false)
    expect(persist).not.toHaveBeenCalled()
    await addNote('persist-a', 'a note')
    await waitFor(() => expect(persist).toHaveBeenCalledTimes(1))
    resetPersistence()
    fakeStorage(true)
    await saveTracking({ propertyId: 'persist-a', status: 'called', date: '', updatedAt: 1 })
    await waitFor(() => expect(persist).toHaveBeenCalledTimes(1))
  })
})
