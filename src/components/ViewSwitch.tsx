import { useT } from '../i18n/useLanguage'

export type Layout = 'panes' | 'table'

interface Props {
  layout: Layout
  onChange: (layout: Layout) => void
}

/** Larger screens only: the map and list side by side, or one wide table. (Phones switch between map and list instead.) */
export function ViewSwitch({ layout, onChange }: Props) {
  const t = useT()
  return (
    <div className="layout-switch" role="group" aria-label={t.views.layout}>
      <button type="button" aria-pressed={layout === 'panes'} onClick={() => onChange('panes')}>
        {t.views.mapAndList}
      </button>
      <button type="button" aria-pressed={layout === 'table'} onClick={() => onChange('table')}>
        {t.views.table}
      </button>
    </div>
  )
}
