export type Layout = 'panes' | 'table'

interface Props {
  layout: Layout
  onChange: (layout: Layout) => void
}

/** Larger screens only: the map and list side by side, or one wide table. (Phones switch between map and list instead.) */
export function ViewSwitch({ layout, onChange }: Props) {
  return (
    <div className="layout-switch" role="group" aria-label="Layout">
      <button type="button" aria-pressed={layout === 'panes'} onClick={() => onChange('panes')}>
        Map and list
      </button>
      <button type="button" aria-pressed={layout === 'table'} onClick={() => onChange('table')}>
        Table
      </button>
    </div>
  )
}
