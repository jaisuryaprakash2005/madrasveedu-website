import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PropertyImage } from '../components/PropertyCard'
import { X } from '../components/DetailIcons'
import { api } from '../lib/api'
import { compareStore } from '../lib/discovery'
import { FURNISHING_LABEL, POSTED_BY_LABEL, PROPERTY_TYPE_LABEL, formatPrice, headline } from '../lib/format'
import type { Paged, Property } from '../lib/types'

type Row = { label: string; value: (p: Property) => string | number | null | undefined; best?: 'min' | 'max'; num?: (p: Property) => number | null }

const ppsf = (p: Property) => (p.listingType === 'sale' && p.areaSqft ? Math.round(p.price / p.areaSqft) : null)

const ROWS: Row[] = [
  { label: 'Price', value: (p) => formatPrice(p.price, p.listingType), best: 'min', num: (p) => p.price },
  { label: 'Price / sq.ft', value: (p) => (ppsf(p) ? `₹${ppsf(p)!.toLocaleString('en-IN')}` : '—'), best: 'min', num: ppsf },
  { label: 'Built-up area', value: (p) => `${p.areaSqft.toLocaleString('en-IN')} sq.ft`, best: 'max', num: (p) => p.areaSqft },
  { label: 'Type', value: (p) => PROPERTY_TYPE_LABEL[p.propertyType] ?? p.propertyType },
  { label: 'Bedrooms', value: (p) => (p.bhk ? `${p.bhk} BHK` : '—') },
  { label: 'Bathrooms', value: (p) => p.bathrooms ?? '—' },
  { label: 'Furnishing', value: (p) => (p.propertyType === 'plot' ? '—' : FURNISHING_LABEL[p.furnishing] ?? p.furnishing) },
  { label: 'Possession', value: (p) => (p.extraDetails?.propertyStatus ? String(p.extraDetails.propertyStatus) : '—') },
  { label: 'Locality', value: (p) => `${p.locality}, ${p.city}` },
  { label: 'Builder', value: (p) => (p.extraDetails?.builderName ? String(p.extraDetails.builderName) : '—') },
  { label: 'Posted by', value: (p) => POSTED_BY_LABEL[p.postedBy] ?? p.postedBy },
  { label: 'Amenities', value: (p) => p.amenities.length, best: 'max', num: (p) => p.amenities.length },
]

/** Side-by-side comparison of up to three live listings, loaded fresh from the API. */
export default function Compare() {
  const ids = compareStore.use()
  const [items, setItems] = useState<Property[] | null>(null)
  const [missing, setMissing] = useState<number[]>([])

  useEffect(() => {
    document.title = 'Compare properties | MadrasVeedu'
    let alive = true
    if (ids.length === 0) {
      setItems([])
      return
    }
    // List endpoint with ?ids= returns only live listings and doesn't inflate view counts.
    api<Paged<Property>>(`/properties?ids=${ids.join(',')}&limit=${ids.length}`)
      .then((r) => {
        if (!alive) return
        const byId = new Map(r.items.map((p) => [p.id, p]))
        setItems(ids.map((id) => byId.get(id)).filter((p): p is Property => !!p))
        setMissing(ids.filter((id) => !byId.has(id)))
      })
      .catch(() => alive && setItems([]))
    return () => {
      alive = false
    }
  }, [ids])

  // Listings that were removed or unpublished drop out of the comparison automatically.
  useEffect(() => {
    if (missing.length) compareStore.set((list) => list.filter((id) => !missing.includes(id)))
  }, [missing])

  const bestIndex = (row: Row): number | null => {
    if (!row.best || !row.num || !items || items.length < 2) return null
    // A monthly rent and a sale price aren't comparable — don't crown a "best" price across them.
    if (row.label.startsWith('Price') && new Set(items.map((p) => p.listingType)).size > 1) return null
    const vals = items.map((p) => row.num!(p))
    if (vals.some((v) => v === null)) return null
    const target = row.best === 'min' ? Math.min(...(vals as number[])) : Math.max(...(vals as number[]))
    const winners = vals.filter((v) => v === target)
    return winners.length === 1 ? vals.indexOf(target) : null
  }

  const allAmenities = items ? [...new Set(items.flatMap((p) => p.amenities))].sort() : []

  return (
    <div className="container page-pad compare-page">
      <div className="section-head">
        <div>
          <span className="eyebrow">Side by side</span>
          <h1>Compare properties</h1>
          <p className="muted">Live data for up to three listings, side by side. Best value in each row is highlighted.</p>
        </div>
        <Link to="/properties" className="link-more">Add more from search →</Link>
      </div>

      {items === null ? (
        <div className="compare-skeleton">{ids.map((id) => <div key={id} className="skeleton-card" />)}</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <p>Nothing to compare yet. Use the compare button on any property card to add it here.</p>
          <Link to="/properties" className="btn btn-primary">Browse properties</Link>
        </div>
      ) : (
        <div className="compare-scroll">
          <table className="compare-table" style={{ ['--cols' as string]: items.length }}>
            <thead>
              <tr>
                <th scope="col"><span className="sr-only">Feature</span></th>
                {items.map((p) => (
                  <th scope="col" key={p.id}>
                    <div className="compare-head">
                      <button type="button" className="compare-remove" onClick={() => compareStore.set((l) => l.filter((x) => x !== p.id))} aria-label={`Remove ${p.title}`}>
                        <X size={14} />
                      </button>
                      <Link to={`/property/${p.id}`} className="compare-thumb">
                        <PropertyImage src={p.images[0]} alt={p.title} />
                      </Link>
                      <Link to={`/property/${p.id}`} className="compare-title">{p.title}</Link>
                      <span className="muted small">{headline(p)}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => {
                const best = bestIndex(row)
                return (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {items.map((p, i) => (
                      <td key={p.id} className={best === i ? 'is-best' : ''}>{row.value(p) ?? '—'}</td>
                    ))}
                  </tr>
                )
              })}
              {allAmenities.length > 0 && (
                <tr>
                  <th scope="row">Amenity check</th>
                  {items.map((p) => (
                    <td key={p.id}>
                      <ul className="compare-amenities">
                        {allAmenities.map((a) => (
                          <li key={a} className={p.amenities.includes(a) ? 'has' : 'no'}>
                            <span aria-hidden>{p.amenities.includes(a) ? '✓' : '–'}</span> {a}
                            <span className="sr-only">{p.amenities.includes(a) ? ' available' : ' not listed'}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
              )}
              <tr>
                <th scope="row" />
                {items.map((p) => (
                  <td key={p.id}>
                    <Link to={`/property/${p.id}`} className="btn btn-primary btn-sm btn-block">View & enquire</Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
