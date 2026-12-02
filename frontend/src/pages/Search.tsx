import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PropertyCard from '../components/PropertyCard'
import { SearchResultsMap } from '../components/PropertyMap'
import { api } from '../lib/api'
import { CHENNAI_LOCALITIES, CITIES, CITY_LOCALITIES, PROPERTY_TYPES } from '../lib/constants'
import { PROPERTY_TYPE_LABEL } from '../lib/format'
import type { Paged, Property } from '../lib/types'

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'area_desc', label: 'Largest area' },
  { value: 'popular', label: 'Most viewed' },
]

interface BuilderMeta {
  id: number
  name: string
  logo: string
  operatingAreas: string
  totalProjects: number
  ongoingProjects: number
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
    // Keep relative URL
  }
  return trimmed
}

export default function Search() {
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState<Paged<Property> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')
  const [builderInfo, setBuilderInfo] = useState<BuilderMeta | null>(null)
  const [logoFailed, setLogoFailed] = useState(false)

  const listingType = params.get('listingType') ?? ''
  const builder = params.get('builder') ?? ''
  const userId = params.get('userId') ?? ''
  const ownerName = params.get('ownerName') ?? ''
  const city = params.get('city') ?? ''
  const locality = params.get('locality') ?? ''
  const types = (params.get('propertyType') ?? '').split(',').filter(Boolean)
  const bhks = (params.get('bhk') ?? '').split(',').filter(Boolean)
  const sort = params.get('sort') ?? 'newest'
  const page = Number(params.get('page') ?? 1)

  useEffect(() => {
    if (!builder) {
      setBuilderInfo(null)
      return
    }
    setLogoFailed(false)
    api<{ items: BuilderMeta[] }>('/meta/builders')
      .then((r) => {
        const match = r.items.find((b) => b.name.trim().toLowerCase() === builder.trim().toLowerCase()) ?? null
        setBuilderInfo(match)
      })
      .catch(() => setBuilderInfo(null))
  }, [builder])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    const qs = new URLSearchParams(params)
    qs.set('limit', '12')
    api<Paged<Property>>(`/properties?${qs.toString()}`)
      .then((r) => !cancelled && setData(r))
      .catch((e: Error) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [params])

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const toggleList = (key: string, list: string[], value: string) =>
    update({ [key]: (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]).join(',') })

  const title = (() => {
    if (userId) return `Properties listed by ${ownerName || `User #${userId}`}`
    const kind = types.length === 1 ? PROPERTY_TYPE_LABEL[types[0]] + 's' : 'Properties'
    const lt = listingType === 'rent' ? 'for Rent' : listingType === 'sale' ? 'for Sale' : ''
    const byBuilder = builder ? `by ${builder}` : ''
    const place = locality ? (city ? `${locality}, ${city}` : locality) : (city || 'Chennai')
    return `${kind} ${lt} ${byBuilder} in ${place}`.replace(/\s+/g, ' ').trim()
  })()

  const activeCount = ['listingType', 'propertyType', 'bhk', 'minPrice', 'maxPrice', 'city', 'locality', 'builder', 'userId', 'q'].filter((k) => params.get(k)).length

  const builderLogo = builderInfo && !logoFailed ? normalizeLogoUrl(builderInfo.logo) : ''

  return (
    <div className="container search-page">
      {builder && (
        <div className="builder-search-banner">
          <div className="builder-logo-box">
            {builderLogo ? (
              <img src={builderLogo} alt={builder} referrerPolicy="no-referrer" onError={() => setLogoFailed(true)} />
            ) : (
              <span className="builder-fallback">{builder.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong>{builderInfo?.name ?? builder}</strong>
            <p className="muted" style={{ margin: '2px 0 0', fontSize: '.85rem' }}>
              {builderInfo?.operatingAreas ? `Operating in ${builderInfo.operatingAreas}` : 'Verified Builder Properties'}
              {builderInfo ? ` · ${builderInfo.totalProjects} live ${builderInfo.totalProjects === 1 ? 'project' : 'projects'}` : ''}
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => update({ builder: null })}>
            Clear builder ×
          </button>
        </div>
      )}

      <div className="search-head">
        <div>
          <h1>{title}</h1>
          <p className="muted">
            {data ? `${data.total} verified ${data.total === 1 ? 'listing' : 'listings'}` : 'Searching…'}
            {userId && (
              <>
                {' '}listed by <strong>{ownerName || `User #${userId}`}</strong>{' '}
                <button type="button" className="link-btn" onClick={() => update({ userId: null, ownerName: null })}>(clear)</button>
              </>
            )}
            {builder && (
              <>
                {' '}by <strong>{builder}</strong>{' '}
                <button type="button" className="link-btn" onClick={() => update({ builder: null })}>(clear)</button>
              </>
            )}
            {params.get('q') && <> matching “{params.get('q')}”</>}
          </p>
        </div>
        <div className="search-head-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setViewMode((m) => (m === 'list' ? 'map' : 'list'))}
          >
            {viewMode === 'list' ? '🗺 Map View' : '☰ List View'}
          </button>
          <button className="btn btn-ghost filters-toggle" onClick={() => setFiltersOpen((v) => !v)}>
            Filters {activeCount > 0 && <span className="count-pill">{activeCount}</span>}
          </button>
          <select value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort by">
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <div className="search-quick-pills" role="tablist" aria-label="Quick property type filter">
        {[
          { key: '', label: 'All' },
          { key: 'apartment', label: 'Apartments' },
          { key: 'villa', label: 'Villas' },
          { key: 'independent_house', label: 'Independent House' },
          { key: 'plot', label: 'Plots & Land' },
          { key: 'commercial_office,commercial_shop', label: 'Commercial' },
        ].map((pill) => {
          const active = pill.key === '' ? types.length === 0 : params.get('propertyType') === pill.key
          return (
            <button
              key={pill.label}
              type="button"
              className={`chip ${active ? 'active' : ''}`}
              onClick={() => update({ propertyType: pill.key || null })}
            >
              {pill.label}
            </button>
          )
        })}
      </div>

      <div className="search-layout">
        <aside className={`filters ${filtersOpen ? 'open' : ''}`}>
          <div className="filters-head">
            <strong>Filters</strong>
            {activeCount > 0 && <button className="link-btn" onClick={() => setParams(new URLSearchParams())}>Clear all</button>}
          </div>

          <div className="filter-group">
            <label className="filter-label">Looking to</label>
            <div className="chip-row">
              {[['', 'Any'], ['sale', 'Buy'], ['rent', 'Rent']].map(([v, l]) => (
                <button key={l} className={`chip ${listingType === v ? 'active' : ''}`} onClick={() => update({ listingType: v })}>{l}</button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Keyword</label>
            <input
              defaultValue={params.get('q') ?? ''}
              key={params.get('q') ?? ''}
              placeholder="e.g. sea view, metro"
              onKeyDown={(e) => e.key === 'Enter' && update({ q: (e.target as HTMLInputElement).value.trim() })}
              onBlur={(e) => e.target.value.trim() !== (params.get('q') ?? '') && update({ q: e.target.value.trim() })}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">City</label>
            <select value={city} onChange={(e) => update({ city: e.target.value || null, locality: null })}>
              <option value="">All Cities</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Locality</label>
            <select value={locality} onChange={(e) => update({ locality: e.target.value || null })}>
              <option value="">{city ? `All of ${city}` : 'All Localities'}</option>
              {(city ? (CITY_LOCALITIES[city] || []) : CHENNAI_LOCALITIES).map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Property type</label>
            {PROPERTY_TYPES.map((t) => (
              <label key={t.value} className="check">
                <input type="checkbox" checked={types.includes(t.value)} onChange={() => toggleList('propertyType', types, t.value)} />
                {t.label}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <label className="filter-label">Bedrooms</label>
            <div className="chip-row">
              {['1', '2', '3', '4', '5'].map((b) => (
                <button key={b} className={`chip ${bhks.includes(b) ? 'active' : ''}`} onClick={() => toggleList('bhk', bhks, b)}>
                  {b === '5' ? '5+' : b} BHK
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Budget (₹)</label>
            <div className="range-row">
              <input
                type="number"
                min={0}
                placeholder="Min"
                defaultValue={params.get('minPrice') ?? ''}
                key={`min-${params.get('minPrice')}`}
                onBlur={(e) => e.target.value !== (params.get('minPrice') ?? '') && update({ minPrice: e.target.value })}
              />
              <span>to</span>
              <input
                type="number"
                min={0}
                placeholder="Max"
                defaultValue={params.get('maxPrice') ?? ''}
                key={`max-${params.get('maxPrice')}`}
                onBlur={(e) => e.target.value !== (params.get('maxPrice') ?? '') && update({ maxPrice: e.target.value })}
              />
            </div>
          </div>
          <button className="btn btn-primary btn-block filters-done" onClick={() => setFiltersOpen(false)}>Show results</button>
        </aside>

        <section className="results" style={{ opacity: loading && data ? 0.65 : 1, transition: 'opacity .15s' }}>
          {error && <div className="alert alert-error">{error}</div>}
          {!data && !error && Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton-row" />)}
          {data && data.items.length === 0 && (
            <div className="empty-state">
              <h3>No properties match these filters</h3>
              <p>Try removing a filter or searching a nearby locality.</p>
              <button className="btn btn-ghost" onClick={() => setParams(new URLSearchParams())}>Clear filters</button>
            </div>
          )}
          {viewMode === 'map' && data && data.items.length > 0 ? (
            <SearchResultsMap properties={data.items} />
          ) : (
            <div className="results-list-grid">
              {data?.items.map((p) => <PropertyCard key={p.id} p={p} layout="row" />)}
            </div>
          )}
          {data && data.pages > 1 && (
            <div className="pagination">
              <button className="btn btn-ghost" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>← Prev</button>
              <span>Page {data.page} of {data.pages}</span>
              <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => update({ page: String(page + 1) })}>Next →</button>
            </div>
          )}
          {data && data.items.length > 0 && (
            <div className="results-cta">
              Own a property in Chennai? <Link to="/post-property">List it free →</Link>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
