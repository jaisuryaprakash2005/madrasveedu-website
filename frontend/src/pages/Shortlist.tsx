import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PropertyCard from '../components/PropertyCard'
import { api } from '../lib/api'
import type { Property } from '../lib/types'

export default function Shortlist() {
  const [items, setItems] = useState<Property[] | null>(null)

  useEffect(() => {
    api<{ items: Property[] }>('/shortlist').then((r) => setItems(r.items)).catch(() => setItems([]))
  }, [])

  return (
    <div className="container page-pad">
      <span className="eyebrow">Your collection</span>
      <h1>Shortlisted properties</h1>
      {!items ? (
        <div className="page-loading">Loading…</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <p>Tap ♡ Shortlist on any property to save it here.</p>
          <Link to="/properties" className="btn btn-primary">Browse properties</Link>
        </div>
      ) : (
        <div className="card-grid shortlist-grid">{items.map((p) => <PropertyCard key={p.id} p={p} />)}</div>
      )}
    </div>
  )
}
