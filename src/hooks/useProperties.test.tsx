import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { normalizeRows, type RawRow } from '../data/api'
import fixture from '../test/fixture.json'

vi.mock('../data/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../data/api')>()),
  fetchProperties: vi.fn(),
  fetchSnapshot: vi.fn(),
}))
vi.mock('../data/db', () => ({ readCache: vi.fn(), writeCache: vi.fn(async () => {}) }))
vi.mock('../data/savedData', () => ({
  notifySavedDataChanged: vi.fn(),
  reconcileSavedData: vi.fn(async () => ({ orphans: [], relinked: 0 })),
  setOrphans: vi.fn(),
}))

import { fetchProperties, fetchSnapshot } from '../data/api'
import { readCache, writeCache } from '../data/db'
import { useProperties } from './useProperties'

const live = normalizeRows((fixture as RawRow[]).slice(0, 3))
const saved = normalizeRows((fixture as RawRow[]).slice(0, 2))
const copy = normalizeRows((fixture as RawRow[]).slice(0, 1))

function load() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return renderHook(() => useProperties(), { wrapper })
}

beforeEach(() => {
  vi.mocked(fetchProperties).mockReset()
  vi.mocked(fetchSnapshot).mockReset()
  vi.mocked(readCache).mockReset()
  vi.mocked(writeCache).mockClear()
})

describe('useProperties', () => {
  it('uses the City data when it answers, and never touches the website\'s own copy', async () => {
    vi.mocked(fetchProperties).mockResolvedValue(live)
    const { result } = load()
    await waitFor(() => expect(result.current.data).toEqual(live))
    expect(fetchSnapshot).not.toHaveBeenCalled()
    expect(writeCache).toHaveBeenCalledWith(live)
  })

  it('uses the copy saved in this browser when the City does not answer', async () => {
    vi.mocked(fetchProperties).mockRejectedValue(new Error('portal down'))
    vi.mocked(readCache).mockResolvedValue({ properties: saved, fetchedAt: 1 })
    const { result } = load()
    await waitFor(() => expect(result.current.data).toEqual(saved))
    expect(fetchSnapshot).not.toHaveBeenCalled()
  })

  it('uses the website\'s own copy on a first visit when the City does not answer, without treating it as fresh data', async () => {
    vi.mocked(fetchProperties).mockRejectedValue(new Error('portal down'))
    vi.mocked(readCache).mockResolvedValue(undefined)
    vi.mocked(fetchSnapshot).mockResolvedValue(copy)
    const { result } = load()
    await waitFor(() => expect(result.current.data).toEqual(copy))
    expect(writeCache).not.toHaveBeenCalled()
  })

  it('still says why the City failed when there is no copy at all', async () => {
    vi.mocked(fetchProperties).mockRejectedValue(new Error('portal down'))
    vi.mocked(readCache).mockResolvedValue(undefined)
    vi.mocked(fetchSnapshot).mockRejectedValue(new Error('no copy'))
    const { result } = load()
    await waitFor(() => expect(result.current.error?.message).toBe('portal down'))
  })
})
