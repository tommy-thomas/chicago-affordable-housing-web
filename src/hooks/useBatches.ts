import { useEffect, useRef, useState } from 'react'
import { visibleCount } from '../data/paging'

/**
 * Long lists show a batch of rows at a time (see data/paging.ts). `batchKey` says which list this is: a new search,
 * filter, sort, area or view gives a new key and starts again from the first batch. The open property is always
 * included, so its row is on the page when the details close.
 *
 * Returns how many rows to show, and the function for "Show more", which also moves focus to the first new row (the
 * button it was pressed on moves down with the end of the list).
 */
export function useBatches(batchKey: string, ordered: { id: string }[], openId: string | undefined) {
  const [more, setMore] = useState({ key: batchKey, extra: 0 })
  // When the list changes, forget the batches revealed for the old one (React lets state be reset during render like this).
  if (more.key !== batchKey) setMore({ key: batchKey, extra: 0 })
  const extra = more.key === batchKey ? more.extra : 0
  const openIndex = openId === undefined ? -1 : ordered.findIndex((x) => x.id === openId)
  const visible = visibleCount(extra, openIndex, ordered.length)

  const focusAfterMore = useRef<string | null>(null)
  const showMore = () => {
    focusAfterMore.current = ordered[visible]?.id ?? null
    setMore({ key: batchKey, extra: visible })
  }
  useEffect(() => {
    const id = focusAfterMore.current
    if (!id) return
    focusAfterMore.current = null
    document.querySelector<HTMLElement>(`[data-property-id="${id}"] a`)?.focus()
  }, [visible])

  return { visible, showMore }
}
