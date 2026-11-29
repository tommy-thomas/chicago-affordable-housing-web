import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchProperties } from './api'
import { formatDataDate, parseHttpDate, resetDataDate, saveDataDate, useDataDate } from './dataDate'

afterEach(() => {
  resetDataDate()
  vi.unstubAllGlobals()
})

describe('data date', () => {
  it('reads an HTTP date header, and ignores anything else', () => {
    expect(parseHttpDate('Mon, 02 Jun 2025 23:08:38 GMT')).toBe('2025-06-02T23:08:38.000Z')
    expect(parseHttpDate('yesterday')).toBeNull()
    expect(parseHttpDate('')).toBeNull()
    expect(parseHttpDate(null)).toBeNull()
  })

  it('shows the day as it was in Chicago, not in the reader\'s time zone', () => {
    expect(formatDataDate('2025-06-02T23:08:38.000Z')).toBe('June 2, 2025')
    // 3am UTC on June 3 is still the evening of June 2 in Chicago.
    expect(formatDataDate('2025-06-03T03:00:00.000Z')).toBe('June 2, 2025')
    expect(formatDataDate('2025-01-15T12:00:00.000Z')).toBe('January 15, 2025')
  })

  it('remembers a saved date, tells anything showing it, and survives a page reload', () => {
    const { result } = renderHook(() => useDataDate())
    expect(result.current).toBeNull()
    act(() => saveDataDate('Mon, 02 Jun 2025 23:08:38 GMT'))
    expect(result.current).toBe('2025-06-02T23:08:38.000Z')
    expect(localStorage.getItem('chicago-affordable-housing:data-date')).toBe('2025-06-02T23:08:38.000Z')
  })

  it('does not write to storage again when the date has not changed (every page load saves it)', () => {
    act(() => saveDataDate('Mon, 02 Jun 2025 23:08:38 GMT'))
    const write = vi.spyOn(Storage.prototype, 'setItem')
    try {
      act(() => saveDataDate('Mon, 02 Jun 2025 23:08:38 GMT'))
      expect(write).not.toHaveBeenCalled()
    } finally {
      write.mockRestore()
    }
  })

  it('keeps the old date when a response has no usable one', () => {
    act(() => saveDataDate('Mon, 02 Jun 2025 23:08:38 GMT'))
    act(() => saveDataDate(null))
    act(() => saveDataDate('not a date'))
    const { result } = renderHook(() => useDataDate())
    expect(result.current).toBe('2025-06-02T23:08:38.000Z')
  })

  it('is recorded from the response that delivers the data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('[]', { status: 200, headers: { 'Last-Modified': 'Tue, 03 Jun 2025 10:00:00 GMT' } })),
    )
    await fetchProperties()
    const { result } = renderHook(() => useDataDate())
    expect(result.current).toBe('2025-06-03T10:00:00.000Z')
  })

  it('is not recorded when the portal answers with an error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('no', { status: 500, headers: { 'Last-Modified': 'Tue, 03 Jun 2025 10:00:00 GMT' } })))
    await expect(fetchProperties()).rejects.toThrow()
    const { result } = renderHook(() => useDataDate())
    expect(result.current).toBeNull()
  })
})
