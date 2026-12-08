import type { ReactNode } from 'react'
import { useT } from '../i18n/useLanguage'

interface Props {
  href: string
  children: ReactNode
  className?: string
  /** Extra words for the tooltip, for example what the link will do. */
  title?: string
}

/** A link that opens in a new tab, which it says out loud for screen reader users, and which cannot touch this page. */
export function ExternalLink({ href, children, className, title }: Props) {
  const t = useT()
  return (
    <a href={href} className={className} title={title} target="_blank" rel="noopener noreferrer">
      {children}
      {/* The space sits outside the hidden text so the spoken name is never run together. */}{' '}
      <span className="sr-only">{t.link.opensInNewTab}</span>
    </a>
  )
}
