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
}

/** "598 of 598 properties" and the Reset button, shared by the phone filter bar and the desktop list header. */
export function ResultSummary({ count, total, canReset, onReset, resetFirst = false, compact = false }: Props) {
  const summary = (
    <span className="muted" role="status">
      {count} of {total}
      <span className={compact ? 'sr-only' : undefined}> properties</span>
    </span>
  )
  const reset = (
    <button type="button" disabled={!canReset} onClick={onReset}>
      Reset
    </button>
  )
  return <div className="result-summary">{resetFirst ? <>{reset}{summary}</> : <>{summary}{reset}</>}</div>
}
