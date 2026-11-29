/** How many rows to show at first, and how many more each press of "Show more" adds. */
export const PAGE_SIZE = 100

/**
 * How many rows to show. `extra` is how many "Show more" presses (in rows) the person has made for the current list.
 * `openIndex` is where the property whose details are open sits in the list (or -1): it is always included, so
 * closing the details can put focus back on its row, and a shared link to a property far down the list still shows it.
 */
export function visibleCount(extra: number, openIndex: number, total: number, page: number = PAGE_SIZE): number {
  const base = page + extra
  const needed = openIndex >= 0 ? Math.ceil((openIndex + 1) / page) * page : 0
  return Math.min(total, Math.max(base, needed))
}
