import { useEffect, useId, useRef } from 'react'
import { typeInfo } from '../data/propertyTypes'
import type { Property } from '../types'
import { FavoriteButton } from './FavoriteButton'
import { HowToApply } from './HowToApply'
import { Notes } from './Notes'
import { ExternalLink } from './ExternalLink'
import { listingReportUrl } from '../data/feedback'
import { PhoneLink } from './PhoneLink'
import { ReviewNotice } from './ReviewNotice'
import { ProgressControl } from './ProgressControl'
import { PropertyLink } from './PropertyLink'
import { LazyPropertyMap } from './LazyPropertyMap'
import { typeName } from '../i18n/names'
import { useT } from '../i18n/useLanguage'

interface Props {
  properties: Property[]
  id: string
  /** On a phone the panel is a full-screen sheet and behaves like a modal dialog. */
  phone: boolean
  /** The properties before and after this one in the list as shown, for the Previous and Next links. */
  neighbors?: { previous?: Property; next?: Property }
  onClose: () => void
}

/**
 * A property's details, shown beside the map on a computer and as a sheet over the list on a phone. The map and list
 * stay where they are underneath, so closing the panel puts the person right back where they were.
 */
export function PropertyPanel({ properties, id, phone, neighbors = {}, onClose }: Props) {
  const t = useT()
  const p = properties.find((x) => x.id === id)
  const panelRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const titleId = useId()

  // Move focus into the panel when it opens or switches property, so keyboard and screen reader users land in it.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    // A different property starts at the top of the panel, not wherever the last one was scrolled to.
    panelRef.current?.scrollTo?.(0, 0)
  }, [id])

  // Escape closes the panel, but only when the keypress was meant for it, not for a menu open elsewhere.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const target = e.target as Node | null
      if (target === document.body || (target && panelRef.current?.contains(target))) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const modal = phone ? { role: 'dialog' as const, 'aria-modal': true as const } : {}

  return (
    <section className="detail-panel" ref={panelRef} aria-labelledby={titleId} {...modal}>
      <div className="detail-head">
        <h2 id={titleId} className="detail-title" tabIndex={-1} ref={headingRef}>
          {p ? p.name : t.titles.propertyNotFound}
        </h2>
        {p && <FavoriteButton id={p.id} name={p.name} />}
        <button type="button" className="detail-close" onClick={onClose}>
          {t.details.close}
          <span aria-hidden="true"> ×</span>
        </button>
      </div>
      {(neighbors.previous || neighbors.next) && (
        <nav className="detail-steps" aria-label={t.details.otherProperties}>
          {neighbors.previous ? (
            <PropertyLink id={neighbors.previous.id} className="step-link">
              <span aria-hidden="true">‹ </span>{t.details.previous}<span className="sr-only">: {neighbors.previous.name}</span>
            </PropertyLink>
          ) : (
            <span />
          )}
          {neighbors.next && (
            <PropertyLink id={neighbors.next.id} className="step-link">
              {t.details.next}<span className="sr-only">: {neighbors.next.name}</span>
              <span aria-hidden="true"> ›</span>
            </PropertyLink>
          )}
        </nav>
      )}
      {p ? (
        <div className="detail-body" key={p.id}>
          <dl>
            <dt>{t.details.address}</dt>
            <dd>
              {p.address}
              {p.zip && `, Chicago, IL ${p.zip}`}
            </dd>
            <dt>{t.details.type}</dt>
            <dd>{typeName(t, p.propertyType)}</dd>
            <dt>{t.details.community}</dt>
            <dd>{p.communityArea}</dd>
            <dt>{t.details.units}</dt>
            <dd>{p.units}</dd>
            <dt>{t.details.management}</dt>
            <dd>{p.managementCompany || '—'}</dd>
            <dt>{t.details.phone}</dt>
            <dd>
              <PhoneLink phone={p.phone} />
            </dd>
          </dl>
          <ProgressControl propertyId={p.id} name={p.name} />
          <div className="mini-map">
            <LazyPropertyMap properties={[p]} label={t.map.showing(p.name)} />
          </div>
          <section className="callout" aria-label={t.eligibility.about.label(typeName(t, p.propertyType))}>
            <h3>{t.eligibility.about.heading(typeName(t, p.propertyType))}</h3>
            <p>{typeInfo(t, p.propertyType).summary}</p>
            <p>{typeInfo(t, p.propertyType).whoFor}</p>
            <ReviewNotice />
          </section>
          <HowToApply headingLevel={3} />
          <Notes propertyId={p.id} />
          <p className="report-link">
            <ExternalLink href={listingReportUrl(p)} title={t.details.reportTitle}>
              {t.details.reportProblem}
            </ExternalLink>
          </p>
        </div>
      ) : (
        <div className="detail-body">
          <p>{t.details.notFound}</p>
        </div>
      )}
    </section>
  )
}
