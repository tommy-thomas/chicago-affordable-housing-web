import { useT } from '../i18n/useLanguage'

interface Props {
  count: number
  total: number
  /** Whether there is anything to reset (a filter, a community or some search text). */
  canReset: boolean
  onReset: () => void
  /** Put Reset before the count (used under the search box); otherwise the count comes first. */
  resetFirst?: boolean
  /**
   * Show "598 of 598" without the word "properties", for narrow spaces where the heading beside it already says what is
   * being counted. Screen readers still hear the full "598 of 598 properties".
   */
  compact?: boolean
  /**
   * Said along with the count when there is nothing to show ("No properties match your search and filters."). The count is
   * what screen readers speak when a search or filter changes, so the reason has to come with it.
   */
  emptyMessage?: string
}

/** "598 of 598 properties" and the Reset button, shared by the phone filter bar and the desktop list header. */
export function ResultSummary({ count, total, canReset, onReset, resetFirst = false, compact = false, emptyMessage = '' }: Props) {
  const t = useT()
  const summary = (
    <span className="muted" role="status">
      {count} {t.results.of} {total}
      <span className={compact ? 'sr-only' : undefined}> {t.results.properties}</span>
      {emptyMessage && <span className="sr-only">. {emptyMessage}</span>}
    </span>
  )
  const reset = (
    <button type="button" disabled={!canReset} onClick={onReset}>
      {t.results.reset}
    </button>
  )
  return <div className="result-summary">{resetFirst ? <>{reset}{summary}</> : <>{summary}{reset}</>}</div>
}
