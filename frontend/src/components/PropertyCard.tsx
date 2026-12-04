import { Link } from 'react-router-dom'
import { imageUrl } from '../lib/api'
import { FURNISHING_LABEL, formatPrice, headline, pricePerSqft, timeAgo } from '../lib/format'
import type { Property } from '../lib/types'
import { MapPin } from './DetailIcons'
import { CompareButton, FavoriteButton } from './PropertyActions'

export function PropertyImage({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  if (!src) {
    return (
      <div className={`img-placeholder ${className ?? ''}`} aria-label="No photo">
        <svg viewBox="0 0 64 64" width="48" height="48" aria-hidden>
          <path d="M8 30 32 10l24 20v24H40V38H24v16H8z" fill="currentColor" />
        </svg>
        <span>No photo yet</span>
      </div>
    )
  }
  return <img src={imageUrl(src)} alt={alt} className={className} loading="lazy" />
}

export default function PropertyCard({ p, layout = 'grid', actions = true }: { p: Property; layout?: 'grid' | 'row'; actions?: boolean }) {
  const perSqft = pricePerSqft(p)
  // Action buttons sit beside (not inside) the link so the markup stays valid and keyboard-friendly.
  return (
    <div className={`property-card-wrap ${layout}`}>
    {actions && p.status === 'approved' && (
      <div className="card-actions">
        <CompareButton id={p.id} />
        <FavoriteButton id={p.id} />
      </div>
    )}
    <Link to={`/property/${p.id}`} className={`property-card ${layout}`}>
      <div className="card-media">
        <PropertyImage src={p.images[0]} alt={p.title} />
        <div className="card-badges">
          {p.isFeatured && <span className="badge badge-featured">Featured</span>}
          <span className="badge badge-light">{p.listingType === 'rent' ? 'For Rent' : 'For Sale'}</span>
        </div>
        {p.images.length > 1 && <span className="photo-count" aria-label={`${p.images.length} photos`}>{p.images.length} photos</span>}
        {p.extraDetails?.propertyStatus ? <span className="card-possession">{String(p.extraDetails.propertyStatus)}</span> : null}
      </div>
      <div className="card-body">
        <div className="card-price">
          {formatPrice(p.price, p.listingType)}
          {perSqft && <small>{perSqft}</small>}
        </div>
        <h3 className="card-title">{headline(p)}</h3>
        <p className="card-locality"><MapPin size={13} aria-hidden /> {p.locality}, {p.city}</p>
        <div className="card-facts">
          {p.bhk ? <span>{p.bhk} BHK</span> : null}
          <span>{p.areaSqft.toLocaleString('en-IN')} sq.ft</span>
          {p.propertyType !== 'plot' && <span>{FURNISHING_LABEL[p.furnishing] ?? p.furnishing}</span>}
        </div>
        {layout === 'row' && <p className="card-desc">{p.description}</p>}
        <div className="card-foot">
          <span>{p.postedBy === 'owner' ? 'Owner' : p.postedBy === 'builder' ? 'Builder' : 'Agent'} · {p.contactName}</span>
          <span>{timeAgo(p.reviewedAt ?? p.createdAt)}</span>
        </div>
      </div>
    </Link>
    </div>
  )
}
