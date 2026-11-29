import { Link, useParams } from 'react-router-dom'
import { FavoriteButton } from '../components/FavoriteButton'
import { HowToApply } from '../components/HowToApply'
import { Notes } from '../components/Notes'
import { PhoneLink } from '../components/PhoneLink'
import { PropertyMap } from '../components/PropertyMap'
import { typeInfo } from '../data/propertyTypes'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useProperties } from '../hooks/useProperties'

export function PropertyPage() {
  const { id } = useParams()
  const { data, isPending, error } = useProperties()
  useDocumentTitle(data?.find((x) => x.id === id)?.name ?? 'Property')
  if (isPending) return <p className="status" role="status">Loading locations…</p>
  if (error) return <p className="status" role="alert">Could not load housing data: {error.message}</p>
  const p = data?.find((x) => x.id === id)
  if (!p)
    return (
      <div className="page">
        <p>Property not found.</p>
        <Link to="/">Back to map</Link>
      </div>
    )

  return (
    <div className="page detail">
      <Link to="/">← Back</Link>
      <div className="row between">
        <h1>{p.name}</h1>
        <FavoriteButton id={p.id} name={p.name} />
      </div>
      <dl>
        <dt>Address</dt>
        <dd>{p.address}{p.zip && `, Chicago, IL ${p.zip}`}</dd>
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
      <div className="mini-map">
        <PropertyMap properties={[p]} label={`Map showing the location of ${p.name}`} />
      </div>
      <section className="callout" aria-label={`About ${p.propertyType} housing`}>
        <h2>About {p.propertyType}</h2>
        <p>{typeInfo(p.propertyType).summary}</p>
        <p>{typeInfo(p.propertyType).whoFor}</p>
      </section>
      <HowToApply />
      <Notes key={p.id} propertyId={p.id} />
    </div>
  )
}
