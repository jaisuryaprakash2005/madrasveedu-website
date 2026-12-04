import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'

interface BuilderItem {
  id: number
  name: string
  logo: string
  operatingAreas: string
  totalProjects: number
  ongoingProjects: number
  link: string
}

function normalizeLogoUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed, window.location.origin)
    if (parsed.hostname.includes('google.') && parsed.pathname === '/imgres') {
      const imgurl = parsed.searchParams.get('imgurl')
      if (imgurl) return imgurl
    }
  } catch {
    // keep original
  }
  return trimmed
}

export default function Builders() {
  const [builders, setBuilders] = useState<BuilderItem[]>([])
  const [failedLogos, setFailedLogos] = useState<Record<number, boolean>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ items: BuilderItem[] }>('/meta/builders')
      .then((r) => setBuilders(r.items))
      .catch(() => setBuilders([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="container" style={{ paddingTop: '40px', paddingBottom: '60px' }}>
      <div className="section-head" style={{ marginBottom: '32px' }}>
        <div>
          <span className="eyebrow">Developers</span>
          <h1 className="page-title">Top Builders</h1>
          <p style={{ color: 'var(--muted)' }}>Trusted developers curated by MadrasVeedu</p>
        </div>
        <Link to="/properties" className="link-more">Browse all properties →</Link>
      </div>

      {loading ? (
        <div className="builders-page-grid">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="builder-card-v skeleton-card" style={{ height: '220px' }} />
          ))}
        </div>
      ) : builders.length === 0 ? (
        <div className="empty-state">
          <p>No builders have been added yet. Check back soon!</p>
        </div>
      ) : (
        <div className="builders-page-grid">
          {builders.map((b) => {
            const logoSrc = failedLogos[b.id] ? '' : normalizeLogoUrl(b.logo)
            const areas = b.operatingAreas
              ? b.operatingAreas.split(',').map((s) => s.trim()).filter(Boolean)
              : []
            return (
              <Link
                key={b.id}
                to={`/properties?builder=${encodeURIComponent(b.name)}`}
                className="builder-card-v"
              >
                <div className="builder-logo-centered">
                  {logoSrc ? (
                    <img
                      src={logoSrc}
                      alt={b.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() => setFailedLogos((prev) => ({ ...prev, [b.id]: true }))}
                    />
                  ) : (
                    <span className="builder-fallback-v">{b.name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <strong className="builder-name-v">{b.name}</strong>
                <p className="builder-meta-line">
                  {b.totalProjects > 0 ? `${b.totalProjects} Properties` : 'New Builder'}
                  {areas.length > 0 && ` | ${areas.length} ${areas.length === 1 ? 'City' : 'Cities'}`}
                </p>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
