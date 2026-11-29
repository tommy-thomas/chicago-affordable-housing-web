import { useEffect, useId, useRef } from 'react'
import { typeInfo } from '../data/propertyTypes'
import type { Property } from '../types'
import { FavoriteButton } from './FavoriteButton'
import { HowToApply } from './HowToApply'
import { Notes } from './Notes'
import { ExternalLink } from './ExternalLink'
import { listingReportUrl } from '../data/feedback'
import { PhoneLink } from './PhoneLink'
import { ProgressControl } from './ProgressControl'
import { PropertyLink } from './PropertyLink'
import { LazyPropertyMap } from './LazyPropertyMap'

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
          {p ? p.name : 'Property not found'}
        </h2>
        {p && <FavoriteButton id={p.id} name={p.name} />}
        <button type="button" className="detail-close" onClick={onClose}>
          Close
          <span aria-hidden="true"> ×</span>
        </button>
      </div>
      {(neighbors.previous || neighbors.next) && (
        <nav className="detail-steps" aria-label="Other properties in the list">
          {neighbors.previous ? (
            <PropertyLink id={neighbors.previous.id} className="step-link">
              <span aria-hidden="true">‹ </span>Previous<span className="sr-only">: {neighbors.previous.name}</span>
            </PropertyLink>
          ) : (
            <span />
          )}
          {neighbors.next && (
            <PropertyLink id={neighbors.next.id} className="step-link">
              Next<span className="sr-only">: {neighbors.next.name}</span>
              <span aria-hidden="true"> ›</span>
            </PropertyLink>
          )}
        </nav>
      )}
      {p ? (
        <div className="detail-body" key={p.id}>
          <dl>
            <dt>Address</dt>
            <dd>
              {p.address}
              {p.zip && `, Chicago, IL ${p.zip}`}
            </dd>
            <dt>Property type</dt>
            <dd>{p.propertyType}</dd>
            <dt>Community area</dt>
            <dd>{p.communityArea}</dd>
            <dt>Number of units</dt>
            <dd>{p.units}</dd>
            <dt>Management company</dt>
            <dd>{p.managementCompany || '—'}</dd>
            <dt>Phone number</dt>
            <dd>
              <PhoneLink phone={p.phone} />
            </dd>
          </dl>
          <ProgressControl propertyId={p.id} name={p.name} />
          <div className="mini-map">
            <LazyPropertyMap properties={[p]} label={`Map showing the location of ${p.name}`} />
          </div>
          <section className="callout" aria-label={`About ${p.propertyType} housing`}>
            <h3>About {p.propertyType}</h3>
            <p>{typeInfo(p.propertyType).summary}</p>
            <p>{typeInfo(p.propertyType).whoFor}</p>
          </section>
          <HowToApply headingLevel={3} />
          <Notes propertyId={p.id} />
          <p className="report-link">
            <ExternalLink href={listingReportUrl(p)} title="Opens a public GitHub page, with this listing's name and address filled in">
              Report a problem with this listing
            </ExternalLink>
          </p>
        </div>
      ) : (
        <div className="detail-body">
          <p>We could not find that property. It may have been removed from the City's list.</p>
        </div>
      )}
    </section>
  )
}
