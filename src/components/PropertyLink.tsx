import type { ReactNode } from 'react'
import { Link, useLocation, useMatch } from 'react-router-dom'
import { rememberOpener } from '../hooks/propertyOpener'

interface Props {
  id: string
  className?: string
  children: ReactNode
}

/** Where a property's details were opened from, so closing them can return there. */
export interface OpenedFrom {
  origin?: string
}

/**
 * A link that opens a property's details. It keeps the current search and filters in the address, and when details
 * are already open it replaces them instead of stacking another history entry, so Back and Close stay predictable.
 */
export function PropertyLink({ id, className, children }: Props) {
  const alreadyOpen = useMatch('/property/:id') !== null
  const location = useLocation()
  const origin = alreadyOpen ? (location.state as OpenedFrom | null)?.origin : location.pathname
  return (
    <Link
      to={{ pathname: `/property/${id}`, search: location.search }}
      state={{ origin } satisfies OpenedFrom}
      replace={alreadyOpen}
      className={className}
      onClick={(e) => rememberOpener(id, e.currentTarget)}
    >
      {children}
    </Link>
  )
}
