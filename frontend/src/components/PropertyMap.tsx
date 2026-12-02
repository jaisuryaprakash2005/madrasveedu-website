import { useCallback, useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { formatPrice } from '../lib/format'
import type { Property } from '../lib/types'

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN ?? ''

const STYLES = {
  streets: 'mapbox://styles/mapbox/streets-v12',
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
} as const

const geoCache = new Map<string, { lat: number; lng: number }>()

async function geocodePlace(query: string): Promise<{ lat: number; lng: number } | null> {
  const key = query.trim().toLowerCase()
  if (!key || !MAPBOX_TOKEN) return null
  if (geoCache.has(key)) return geoCache.get(key)!
  try {
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_TOKEN}&country=IN&limit=1`,
    )
    const data = (await res.json()) as { features?: { center: [number, number] }[] }
    const center = data.features?.[0]?.center
    if (center) {
      const coords = { lng: center[0], lat: center[1] }
      geoCache.set(key, coords)
      return coords
    }
  } catch {
    // Fallback to default Chennai center
  }
  return null
}

function getPropertyCoords(p: Property): { lat: number; lng: number } | null {
  const ex = (p.extraDetails ?? {}) as Record<string, unknown>
  const lat = typeof ex.latitude === 'number' ? ex.latitude : Number(ex.latitude)
  const lng = typeof ex.longitude === 'number' ? ex.longitude : Number(ex.longitude)
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
    return { lat, lng }
  }
  return null
}

export function SinglePropertyMap({ property }: { property: Property }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [styleMode, setStyleMode] = useState<'streets' | 'satellite'>('streets')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(() => getPropertyCoords(property))

  useEffect(() => {
    const direct = getPropertyCoords(property)
    if (direct) {
      setCoords(direct)
      return
    }
    const q = [property.address, property.locality, property.city || 'Chennai', 'India'].filter(Boolean).join(', ')
    void geocodePlace(q).then((res) => {
      setCoords(res ?? { lat: 13.0827, lng: 80.2707 })
    })
  }, [property])

  useEffect(() => {
    if (!containerRef.current || !coords || !MAPBOX_TOKEN) return
    mapboxgl.accessToken = MAPBOX_TOKEN
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: STYLES[styleMode],
      center: [coords.lng, coords.lat],
      zoom: 14,
    })
    map.addControl(new mapboxgl.NavigationControl(), 'bottom-right')
    new mapboxgl.Marker({ color: '#B5121B' })
      .setLngLat([coords.lng, coords.lat])
      .setPopup(
        new mapboxgl.Popup({ offset: 25 }).setHTML(
          `<strong>${property.title}</strong><br/><span style="color:#666">${property.locality}, ${property.city}</span>`,
        ),
      )
      .addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [coords, property.title, property.locality, property.city])

  useEffect(() => {
    if (mapRef.current) mapRef.current.setStyle(STYLES[styleMode])
  }, [styleMode])

  if (!MAPBOX_TOKEN) return null

  return (
    <div id="location" className="panel">
      <div className="map-head">
        <div>
          <h2>Location &amp; Map</h2>
          <p className="muted" style={{ margin: 0 }}>
            📍 {property.address ? `${property.address}, ` : ''}{property.locality}, {property.city}
          </p>
        </div>
        <div className="map-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setStyleMode((s) => (s === 'streets' ? 'satellite' : 'streets'))}
          >
            {styleMode === 'streets' ? '🛰 Satellite' : '🗺 Streets'}
          </button>
          {coords && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-sm"
            >
              Get Directions ↗
            </a>
          )}
        </div>
      </div>
      <div ref={containerRef} className="mapbox-canvas" />
    </div>
  )
}

// ─── MapPicker ────────────────────────────────────────────────────────────────
export interface MapPickedLocation {
  city: string
  locality: string
  address: string
  postalCode: string
  lat: number
  lng: number
}

async function reverseGeocode(lat: number, lng: number): Promise<MapPickedLocation> {
  const fallback: MapPickedLocation = { city: 'Chennai', locality: '', address: '', postalCode: '', lat, lng }
  if (!MAPBOX_TOKEN) return fallback
  try {
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${MAPBOX_TOKEN}&types=address,neighborhood,locality,place,postcode&country=IN&language=en`,
    )
    const data = (await res.json()) as {
      features?: {
        place_type: string[]
        place_name: string
        text: string
        context?: { id: string; text: string }[]
      }[]
    }
    if (!data.features?.length) return fallback

    let city = ''
    let locality = ''
    let address = ''
    let postalCode = ''

    // Walk the first feature's context hierarchy
    const feature = data.features[0]
    const ctx = feature.context ?? []

    // address = full place name (first feature)
    address = feature.place_name.split(',').slice(0, 3).join(',').trim()

    for (const c of ctx) {
      if (c.id.startsWith('postcode')) postalCode = c.text
      else if (c.id.startsWith('neighborhood') || c.id.startsWith('locality')) {
        if (!locality) locality = c.text
      } else if (c.id.startsWith('place')) {
        if (!city) city = c.text
      } else if (c.id.startsWith('district') || c.id.startsWith('region')) {
        // ignore state level
      }
    }

    // If the first feature itself is a neighborhood/locality use it
    if (!locality && (feature.place_type.includes('neighborhood') || feature.place_type.includes('locality'))) {
      locality = feature.text
    }

    // Fallback: use the text of the first feature as locality
    if (!locality) locality = feature.text

    return { city: city || 'Chennai', locality, address, postalCode, lat, lng }
  } catch {
    return fallback
  }
}

export function MapPicker({
  onPick,
  onClose,
  initialLat = 13.0827,
  initialLng = 80.2707,
}: {
  onPick: (loc: MapPickedLocation) => void
  onClose: () => void
  initialLat?: number
  initialLng?: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markerRef = useRef<mapboxgl.Marker | null>(null)
  const [picking, setPicking] = useState(false)
  const [preview, setPreview] = useState<MapPickedLocation | null>(null)

  const doReverse = useCallback(async (lat: number, lng: number) => {
    setPicking(true)
    const loc = await reverseGeocode(lat, lng)
    setPreview(loc)
    setPicking(false)
  }, [])

  useEffect(() => {
    if (!containerRef.current || !MAPBOX_TOKEN) return
    mapboxgl.accessToken = MAPBOX_TOKEN

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [initialLng, initialLat],
      zoom: 13,
    })
    map.addControl(new mapboxgl.NavigationControl(), 'bottom-right')

    // Draggable red marker
    const marker = new mapboxgl.Marker({ color: '#B5121B', draggable: true })
      .setLngLat([initialLng, initialLat])
      .addTo(map)

    marker.on('dragend', () => {
      const { lat, lng } = marker.getLngLat()
      void doReverse(lat, lng)
    })

    // Click on map moves marker
    map.on('click', (e) => {
      marker.setLngLat([e.lngLat.lng, e.lngLat.lat])
      void doReverse(e.lngLat.lat, e.lngLat.lng)
    })

    mapRef.current = map
    markerRef.current = marker

    // Initial reverse geocode
    void doReverse(initialLat, initialLng)

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!MAPBOX_TOKEN) return null

  return (
    <div className="map-picker-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="map-picker-modal">
        <div className="map-picker-header">
          <div>
            <h3>📍 Pin your property location</h3>
            <p className="muted small">Click anywhere on the map or drag the red pin to set the exact location.</p>
          </div>
          <button type="button" className="map-picker-close" onClick={onClose}>✕</button>
        </div>

        <div ref={containerRef} className="map-picker-canvas" />

        <div className="map-picker-footer">
          {picking && <span className="muted small">🔍 Looking up address…</span>}
          {!picking && preview && (
            <div className="map-picker-preview">
              <div className="map-picker-preview-row">
                <span className="map-picker-label">City</span>
                <span>{preview.city || '—'}</span>
              </div>
              <div className="map-picker-preview-row">
                <span className="map-picker-label">Locality</span>
                <span>{preview.locality || '—'}</span>
              </div>
              <div className="map-picker-preview-row">
                <span className="map-picker-label">Address</span>
                <span>{preview.address || '—'}</span>
              </div>
              <div className="map-picker-preview-row">
                <span className="map-picker-label">Pin Code</span>
                <span>{preview.postalCode || '—'}</span>
              </div>
            </div>
          )}
          <div className="btn-row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!preview || picking}
              onClick={() => { if (preview) onPick(preview) }}
            >
              ✓ Use this location
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── SearchResultsMap ─────────────────────────────────────────────────────────
export function SearchResultsMap({ properties }: { properties: Property[] }) {  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [styleMode, setStyleMode] = useState<'streets' | 'satellite'>('streets')
  const [points, setPoints] = useState<{ property: Property; lat: number; lng: number }[]>([])

  useEffect(() => {
    let cancelled = false
    async function resolveAll() {
      const resolved: { property: Property; lat: number; lng: number }[] = []
      for (let i = 0; i < properties.length; i += 1) {
        const p = properties[i]
        const direct = getPropertyCoords(p)
        if (direct) {
          resolved.push({ property: p, ...direct })
          continue
        }
        const c = await geocodePlace(`${p.locality}, ${p.city || 'Chennai'}, India`)
        if (c) {
          // Slight deterministic offset so multiple properties in the same locality don't overlap identically
          const angle = (i * 137.5 * Math.PI) / 180
          const offset = 0.0018 * ((i % 5) + 1)
          resolved.push({
            property: p,
            lat: c.lat + Math.sin(angle) * offset,
            lng: c.lng + Math.cos(angle) * offset,
          })
        }
      }
      if (!cancelled) setPoints(resolved)
    }
    void resolveAll()
    return () => {
      cancelled = true
    }
  }, [properties])

  useEffect(() => {
    if (!containerRef.current || !MAPBOX_TOKEN) return
    mapboxgl.accessToken = MAPBOX_TOKEN
    const center: [number, number] = points[0] ? [points[0].lng, points[0].lat] : [80.2707, 13.0827]
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: STYLES[styleMode],
      center,
      zoom: 11.5,
    })
    map.addControl(new mapboxgl.NavigationControl(), 'bottom-right')

    const bounds = new mapboxgl.LngLatBounds()
    for (const pt of points) {
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'mapbox-price-pin'
      el.textContent = formatPrice(pt.property.price, pt.property.listingType)

      const img = pt.property.images[0]
        ? `<img src="${pt.property.images[0]}" style="width:100%;height:96px;object-fit:cover;border-radius:8px;margin-bottom:6px;" />`
        : ''
      const popup = new mapboxgl.Popup({ offset: 22 }).setHTML(
        `<div style="width:210px;font-family:inherit;">
          ${img}
          <strong style="display:block;font-size:13px;line-height:1.3;margin-bottom:3px;">${pt.property.title}</strong>
          <div style="font-size:12px;color:#666;margin-bottom:6px;">${pt.property.locality} · ${formatPrice(pt.property.price, pt.property.listingType)}</div>
          <a href="/property/${pt.property.id}" style="color:#B5121B;font-weight:700;font-size:12px;text-decoration:none;">View Property →</a>
        </div>`,
      )
      new mapboxgl.Marker({ element: el }).setLngLat([pt.lng, pt.lat]).setPopup(popup).addTo(map)
      bounds.extend([pt.lng, pt.lat])
    }
    if (points.length > 1) {
      map.fitBounds(bounds, { padding: 50, maxZoom: 14 })
    }
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [points])

  useEffect(() => {
    if (mapRef.current) mapRef.current.setStyle(STYLES[styleMode])
  }, [styleMode])

  if (!MAPBOX_TOKEN) return null

  return (
    <div className="panel" style={{ padding: 14 }}>
      <div className="map-head" style={{ marginBottom: 10 }}>
        <span className="muted small">Showing {points.length} {points.length === 1 ? 'property' : 'properties'} on Mapbox</span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setStyleMode((s) => (s === 'streets' ? 'satellite' : 'streets'))}
        >
          {styleMode === 'streets' ? '🛰 Satellite' : '🗺 Streets'}
        </button>
      </div>
      <div ref={containerRef} className="mapbox-canvas mapbox-canvas-lg" />
    </div>
  )
}
