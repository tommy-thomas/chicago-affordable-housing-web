export interface Snapshot {
  updated: string | null
  fetched: string
  rows: Record<string, string>[]
}
export const DATA_URL: string
export const LIVE_SNAPSHOT_URL: string
export const OUT_FILE: string
export const SEED_FILE: string
export const FIELDS: string[]
export const MIN_ROWS: number
export function isUsableSnapshot(value: unknown): boolean
export function buildSnapshot(rows: unknown, lastModified: string | null, now?: Date): Snapshot | null
export function run(options?: {
  fetchImpl?: typeof fetch
  file?: string
  seedFile?: string
  log?: (message: string) => void
  sleep?: (ms: number) => Promise<void>
  attempts?: number
  timeoutMs?: number
  retryMs?: number
}): Promise<'city' | 'live' | 'kept' | 'seed' | 'none'>
