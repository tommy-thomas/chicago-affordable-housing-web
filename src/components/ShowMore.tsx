import { PAGE_SIZE } from '../data/paging'
import { useT } from '../i18n/useLanguage'

interface Props {
  shown: number
  total: number
  onMore: () => void
}

/**
 * Under a long list: how many are showing, and a button for the next batch. Nothing loads by itself while scrolling,
 * so keyboard and screen reader users are never pulled around. The count is announced after each press.
 */
export function ShowMore({ shown, total, onMore }: Props) {
  const t = useT()
  if (total <= PAGE_SIZE) return null
  const left = total - shown
  return (
    <div className="show-more">
      <p className="muted" role="status">
        {t.results.showing(shown, total)}
      </p>
      {left > 0 && (
        <button type="button" onClick={onMore}>
          {t.results.showMore(Math.min(PAGE_SIZE, left), left)}
        </button>
      )}
    </div>
  )
}
