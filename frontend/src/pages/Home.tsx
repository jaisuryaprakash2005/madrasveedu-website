import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AnimatedNumber from '../components/AnimatedNumber'
import PropertyCard from '../components/PropertyCard'
import { clearRecentlyViewed, recentStore } from '../lib/discovery'
import SearchBox from '../components/SearchBox'
import { ArrowRight, Award, ChevronDown, Home as HomeIcon, MapPin, ShieldCheck, Users } from '../components/DetailIcons'
import { api } from '../lib/api'
import type { Paged, Property } from '../lib/types'

interface BuilderItem {
  id: number
  name: string
  logo: string
  operatingAreas: string
  totalProjects: number
  ongoingProjects: number
  link: string
}

interface YoutubeItem {
  id: number
  title: string
  youtubeUrl: string
  description: string
  category: string
}

interface ContentItem {
  id: string
  title: string
  subtitle: string
  imageUrl?: string
  image?: string
  link?: string
}

function getYouTubeThumb(url: string): string {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/)
  return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80'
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
    // Keep original relative/string URL
  }
  return trimmed
}

interface Stats {
  liveListings: number
  /** Distinct localities with live listings (added Dec 2026; `localities` is capped at 12). */
  localityCount?: number
  localities: { locality: string; count: number }[]
  byListing: { listingType: string; count: number }[]
  byType: { propertyType: string; count: number }[]
}

const HERO_BANNERS = [
  {
    title: 'Find your veedu in Chennai',
    subtitle: 'Homes, flats, villas, plots and commercial spaces — every listing verified by the MadrasVeedu team.',
    image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1920&auto=format&fit=crop&q=85',
  },
  {
    title: 'Discover Premium Chennai Communities',
    subtitle: 'Hand-picked apartments and gated villas across Anna Nagar, Adyar, Velachery, and OMR.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1920&auto=format&fit=crop&q=85',
  },
  {
    title: 'Verified Plots & Luxury Villas',
    subtitle: 'Direct owner & builder listings with 100% admin verification before going live.',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1920&auto=format&fit=crop&q=85',
  },
]

const VALUE_PROPS = [
  { Icon: ShieldCheck, title: '100% Verified', subtitle: 'Properties', desc: 'Every listing checked & verified by our admin team.' },
  { Icon: Users, title: 'Direct Owner', subtitle: 'Connect', desc: 'Talk directly with genuine owners and trusted builders.' },
  { Icon: Award, title: 'Zero Brokerage', subtitle: 'Options', desc: 'Browse verified owner listings with 0% brokerage fees.' },
  { Icon: MapPin, title: 'Chennai Local', subtitle: 'Expertise', desc: 'Curated homes across Anna Nagar, Adyar, OMR & more.' },
]

const CATEGORIES = [
  {
    icon: '🏢',
    label: 'Apartments',
    tagline: 'High-rise & gated communities',
    image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=700&q=80',
    to: '/properties?propertyType=apartment',
    type: 'apartment',
  },
  {
    icon: '🏠',
    label: 'Independent Houses',
    tagline: 'Standalone family homes',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=700&q=80',
    to: '/properties?propertyType=independent_house',
    type: 'independent_house',
  },
  {
    icon: '🏡',
    label: 'Luxury Villas',
    tagline: 'Private garden & spacious living',
    image: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?w=700&q=80',
    to: '/properties?propertyType=villa',
    type: 'villa',
  },
  {
    icon: '🌳',
    label: 'Plots & Land',
    tagline: 'CMDA / DTCP approved layouts',
    image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=700&q=80',
    to: '/properties?propertyType=plot',
    type: 'plot',
  },
  {
    icon: '🏬',
    label: 'Office Spaces',
    tagline: 'Commercial & IT corridors',
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=700&q=80',
    to: '/properties?propertyType=commercial_office',
    type: 'commercial_office',
  },
  {
    icon: '🛍️',
    label: 'Shops & Showrooms',
    tagline: 'High-street retail spaces',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=700&q=80',
    to: '/properties?propertyType=commercial_shop',
    type: 'commercial_shop',
  },
]

export default function Home() {
  const [latest, setLatest] = useState<Property[] | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [builders, setBuilders] = useState<BuilderItem[]>([])
  const [videos, setVideos] = useState<YoutubeItem[]>([])
  const [topBanners, setTopBanners] = useState<ContentItem[]>([])
  const [ads, setAds] = useState<ContentItem[]>([])
  const [bannerIdx, setBannerIdx] = useState(0)
  const [ytIdx, setYtIdx] = useState(0)
  const [ytPaused, setYtPaused] = useState(false)
  const [failedLogos, setFailedLogos] = useState<Record<number, boolean>>({})

  const latestRef = useRef<HTMLDivElement>(null)
  const recentRef = useRef<HTMLDivElement>(null)
  const recent = recentStore.use()
  const buildersRef = useRef<HTMLDivElement>(null)
  const adsRef = useRef<HTMLDivElement>(null)
  const localityRef = useRef<HTMLDivElement>(null)

  const bannerList = topBanners.length > 0 ? topBanners : HERO_BANNERS

  const scrollTrack = (ref: React.RefObject<HTMLDivElement | null>, dx: number) => {
    ref.current?.scrollBy({ left: dx, behavior: 'smooth' })
  }

  useEffect(() => {
    if (videos.length <= 1 || ytPaused) return
    const t = window.setInterval(() => {
      setYtIdx((prev) => (prev + 1) % videos.length)
    }, 4500)
    return () => window.clearInterval(t)
  }, [videos.length, ytPaused])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBannerIdx((prev) => (prev + 1) % (bannerList.length || 1))
    }, 6000)
    return () => window.clearInterval(timer)
  }, [bannerList.length])

  useEffect(() => {
    api<Paged<Property>>('/properties?limit=12&sort=newest').then((r) => setLatest(r.items)).catch(() => setLatest([]))
    api<Stats>('/meta/stats').then(setStats).catch(() => {})
    api<{ items: BuilderItem[] }>('/meta/builders').then((r) => setBuilders(r.items)).catch(() => setBuilders([]))
    api<{ items: YoutubeItem[] }>('/meta/youtube-links').then((r) => setVideos(r.items)).catch(() => setVideos([]))
    api<{ items: ContentItem[] }>('/meta/content/top_banners').then((r) => {
      if (r.items && r.items.length > 0) setTopBanners(r.items)
    }).catch(() => {})
    api<{ items: ContentItem[] }>('/meta/content/ads').then((r) => {
      if (r.items && r.items.length > 0) setAds(r.items)
    }).catch(() => {})
  }, [])

  const typeCount = (t: string) => stats?.byType.find((x) => x.propertyType === t)?.count ?? 0
  const activeBanner = bannerList[bannerIdx % (bannerList.length || 1)] || HERO_BANNERS[0]
  const pad2 = (n: number) => String(n).padStart(2, '0')

  return (
    <>
      <section className="hero-banner-wrap home-hero">
        <div className="hero-banner">
          {bannerList.map((b, idx) => (
            <div key={'id' in b ? b.id : b.title} className={`hero-slide ${idx === bannerIdx ? 'active' : ''}`}>
              <img
                src={('imageUrl' in b && b.imageUrl) || ('image' in b ? b.image : '')}
                alt={b.title}
                className="hero-slide-img"
                fetchPriority={idx === 0 ? 'high' : 'low'}
              />
            </div>
          ))}
          <div className="hero-banner-overlay" aria-hidden />
          <div className="hero-banner-content">
            <span className="eyebrow eyebrow-light hero-eyebrow">Chennai&apos;s verified property marketplace</span>
            {/* Keyed by slide so the word-by-word reveal replays on every slide change. */}
            <h1 key={`t-${bannerIdx}`} className="hero-title" aria-label={activeBanner.title}>
              {activeBanner.title.split(' ').map((w, i) => (
                <span className="word" aria-hidden key={`${w}-${i}`} style={{ '--i': i } as React.CSSProperties}>
                  <span>{w}</span>
                </span>
              ))}
            </h1>
            <p key={`s-${bannerIdx}`} className="hero-sub">{activeBanner.subtitle}</p>
            <div className="hero-controls">
              <span className="hero-counter" aria-hidden>
                <strong>{pad2(bannerIdx + 1)}</strong> / {pad2(bannerList.length)}
              </span>
              <div className="hero-dots" role="tablist" aria-label="Banner slides">
                {bannerList.map((b, idx) => (
                  <button
                    key={'id' in b ? b.id : b.title}
                    type="button"
                    className={`hero-dot ${idx === bannerIdx ? 'active' : ''}`}
                    onClick={() => setBannerIdx(idx)}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
          <a href="#explore" className="hero-scroll-cue" aria-label="Scroll to explore">
            <span>Scroll</span>
            <ChevronDown size={16} aria-hidden />
          </a>
        </div>

        <div className="hero-search-overlap">
          <SearchBox />
          <div className="hero-stats hero-stats-light">
            <div>
              <span className="hero-stat-icon"><HomeIcon size={18} /></span>
              <strong><AnimatedNumber value={stats?.liveListings} /></strong>
              <span>Verified listings</span>
            </div>
            <div>
              <span className="hero-stat-icon"><MapPin size={18} /></span>
              <strong><AnimatedNumber value={stats?.localityCount ?? stats?.localities.length} /></strong>
              <span>Active localities</span>
            </div>
            <div>
              <span className="hero-stat-icon"><ShieldCheck size={18} /></span>
              <strong>100%</strong>
              <span>Admin-checked</span>
            </div>
          </div>
        </div>
      </section>

      {/* Trust bar — value propositions */}
      <section className="section container value-strip-wrap" aria-label="Why MadrasVeedu">
        <div className="value-grid trust-bar">
          {VALUE_PROPS.map(({ Icon, ...v }) => (
            <div key={v.title} className="value-card trust-item">
              <div className="value-icon"><Icon size={22} aria-hidden /></div>
              <div>
                <strong>{v.title} {v.subtitle}</strong>
                <p>{v.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section container" id="explore">
        <div className="section-head">
          <div>
            <span className="eyebrow">Property types</span>
            <h2>Explore by property type</h2>
            <p>Browse curated residential and commercial spaces across Chennai</p>
          </div>
          <Link to="/properties" className="link-more">All properties <ArrowRight size={15} aria-hidden /></Link>
        </div>
        <div className="category-grid bento-grid">
          {CATEGORIES.map((c, i) => (
            <Link key={c.label} to={c.to} className={`category-card category-card-img bento-${i + 1}`} data-reveal="clip">
              <img src={c.image} alt={c.label} className="category-bg" loading="lazy" />
              <div className="category-scrim" />
              <div className="category-content">
                <span className="category-badge">{typeCount(c.type)} listings</span>
                <strong>{c.label}</strong>
                <small>{c.tagline}</small>
              </div>
              <span className="category-go" aria-hidden><ArrowRight size={18} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section section-sand">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Just in</span>
              <h2>Newly listed</h2>
              <p>Fresh properties approved by our team</p>
            </div>
            <div className="track-controls">
              <button type="button" className="track-btn" onClick={() => scrollTrack(latestRef, -340)} aria-label="Scroll left">‹</button>
              <button type="button" className="track-btn" onClick={() => scrollTrack(latestRef, 340)} aria-label="Scroll right">›</button>
              <Link to="/properties?sort=newest" className="link-more">See more <ArrowRight size={15} aria-hidden /></Link>
            </div>
          </div>
          {latest === null ? (
            <div className="card-grid">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton-card" />)}</div>
          ) : latest.length === 0 ? (
            <div className="empty-state">
              <p>No properties are live yet. Be the first to list yours!</p>
              <Link to="/post-property" className="btn btn-primary">Post Property</Link>
            </div>
          ) : (
            <div className="horizontal-track" ref={latestRef}>
              {latest.map((p) => (
                <div key={p.id} className="track-card-item">
                  <PropertyCard p={p} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {recent.length > 0 && (
        <section className="section container recently-viewed">
          <div className="section-head">
            <div>
              <span className="eyebrow">Your history</span>
              <h2>Recently viewed</h2>
              <p>Pick up where you left off — saved on this device only</p>
            </div>
            <div className="track-controls">
              <button type="button" className="track-btn" onClick={() => scrollTrack(recentRef, -340)} aria-label="Scroll left">‹</button>
              <button type="button" className="track-btn" onClick={() => scrollTrack(recentRef, 340)} aria-label="Scroll right">›</button>
              <button type="button" className="link-more link-btn" onClick={clearRecentlyViewed}>Clear</button>
            </div>
          </div>
          <div className="horizontal-track" ref={recentRef}>
            {recent.map((p) => (
              <div key={p.id} className="track-card-item">
                <PropertyCard p={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Popular localities — numbered editorial index */}
      {stats && stats.localities.length > 0 && (
        <section className="section container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Neighbourhoods</span>
              <h2>Popular localities in Chennai</h2>
              <p>Where verified listings are live right now</p>
            </div>
            <div className="track-controls">
              <button type="button" className="track-btn" onClick={() => scrollTrack(localityRef, -260)} aria-label="Scroll left">‹</button>
              <button type="button" className="track-btn" onClick={() => scrollTrack(localityRef, 260)} aria-label="Scroll right">›</button>
            </div>
          </div>
          <div className="locality-carousel-wrap">
            <button
              type="button"
              className="locality-nav-arrow locality-nav-left"
              onClick={() => scrollTrack(localityRef, -260)}
              aria-label="Previous localities"
            >‹</button>
            <div className="locality-track" ref={localityRef}>
              {stats.localities.map((l, i) => (
                <Link
                  key={l.locality}
                  to={`/properties?locality=${encodeURIComponent(l.locality)}`}
                  className="locality-card"
                >
                  <span className="locality-index" aria-hidden>{pad2(i + 1)}</span>
                  <strong>{l.locality}</strong>
                  <small>{l.count} {l.count === 1 ? 'property' : 'properties'}</small>
                  <span className="locality-go" aria-hidden><ArrowRight size={14} /></span>
                </Link>
              ))}
            </div>
            <button
              type="button"
              className="locality-nav-arrow locality-nav-right"
              onClick={() => scrollTrack(localityRef, 260)}
              aria-label="Next localities"
            >›</button>
          </div>
        </section>
      )}

      {/* YouTube Video Showcase 3D Coverflow (Admin Driven, Auto-Swiping) — cinematic dark band */}
      <section
        className="section section-dark"
        onMouseEnter={() => setYtPaused(true)}
        onMouseLeave={() => setYtPaused(false)}
      >
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow-light">Video spotlight &amp; virtual tours</span>
              <h2>Commercial &amp; Property Video Showcase</h2>
              <p>Watch verified luxury walkthroughs, locality tours &amp; market intelligence curated by MadrasVeedu Admin</p>
            </div>
          </div>

          {videos.length === 0 ? (
            <div className="empty-state">
              <p>No YouTube videos added yet. Add videos in <strong>MV-Admin → YouTube Links</strong> to display them here.</p>
            </div>
          ) : (
            <div className="yt-spotlight-wrap">
              <div className="yt-stage">
                {videos.length > 1 && (
                  <button
                    type="button"
                    className="yt-nav-arrow yt-nav-left"
                    onClick={() => setYtIdx((prev) => (prev === 0 ? videos.length - 1 : prev - 1))}
                    aria-label="Previous video"
                  >
                    ‹
                  </button>
                )}

                <div className="yt-track">
                  {videos.map((v, idx) => {
                    const n = videos.length
                    let diff = idx - ytIdx
                    if (n > 1) {
                      while (diff < -Math.floor(n / 2)) diff += n
                      while (diff > Math.floor(n / 2)) diff -= n
                    }
                    if (Math.abs(diff) > 2) return null

                    let posClass = 'yt-card-center'
                    if (diff === -1) posClass = 'yt-card-left'
                    else if (diff === 1) posClass = 'yt-card-right'
                    else if (diff === -2) posClass = 'yt-card-far-left'
                    else if (diff === 2) posClass = 'yt-card-far-right'

                    return (
                      <a
                        key={v.id}
                        href={v.youtubeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`yt-coverflow-card ${posClass}`}
                        onClick={(e) => {
                          if (diff !== 0) {
                            e.preventDefault()
                            setYtIdx(idx)
                          }
                        }}
                      >
                        <div className="yt-play-ring">▶</div>
                        <span className="yt-cat-pill">{v.category || 'VIRTUAL TOURS'}</span>
                        <h3 className="yt-cf-title">{v.title}</h3>
                        <div className="yt-cf-thumb">
                          <img src={getYouTubeThumb(v.youtubeUrl)} alt={v.title} loading="lazy" />
                          <span className="yt-cf-badge">▶ YouTube</span>
                        </div>
                        {v.description && <p className="yt-cf-desc">{v.description}</p>}
                        <span className="yt-cf-action">Watch on YouTube ↗</span>
                      </a>
                    )
                  })}
                </div>

                {videos.length > 1 && (
                  <button
                    type="button"
                    className="yt-nav-arrow yt-nav-right"
                    onClick={() => setYtIdx((prev) => (prev + 1) % videos.length)}
                    aria-label="Next video"
                  >
                    ›
                  </button>
                )}
              </div>

              {videos.length > 1 && (
                <div className="yt-dots">
                  {videos.map((v, i) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`yt-dot ${i === ytIdx ? 'active' : ''}`}
                      onClick={() => setYtIdx(i)}
                      aria-label={`Slide ${i + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Promotional Ads Section — Cinematic full-bleed carousel */}
      {ads.length > 0 && (
        <section className="section container">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow-gold">Exclusive builder offers</span>
              <h2>Exclusive Deals &amp; Sponsored Properties</h2>
              <p>Special builder offers, launch festivals &amp; pre-negotiated buyer incentives curated by MadrasVeedu</p>
            </div>
          </div>

          <div className="deals-carousel-wrap">
            {ads.length > 2 && (
              <button
                type="button"
                className="deals-nav-arrow deals-nav-left"
                onClick={() => scrollTrack(adsRef, -420)}
                aria-label="Previous deals"
              >‹</button>
            )}
            <div className="deals-carousel-track" ref={adsRef}>
              {ads.map((ad) => {
                /* subtitle format: "price | bhk | sqft | location" */
                const parts = (ad.subtitle || '').split('|').map((s) => s.trim())
                const price = parts[0] || ''
                const bhk   = parts[1] || ''
                const sqft  = parts[2] || ''
                const loc   = parts[3] || ''
                return (
                  <Link
                    key={ad.id}
                    to={ad.link || '/properties'}
                    className="deal-card"
                  >
                    {/* Background photo */}
                    <img
                      className="deal-card-bg"
                      src={ad.imageUrl || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=80'}
                      alt={ad.title}
                      loading="lazy"
                    />

                    {/* Top: builder/project name badge */}
                    <div className="deal-card-top">
                      <span className="deal-project-badge">{ad.title}</span>
                      <span className="deal-sponsored-pill">SPONSORED</span>
                    </div>

                    {/* Bottom overlay: price + specs */}
                    <div className="deal-card-bottom">
                      {price && <div className="deal-price">{price}</div>}
                      <div className="deal-specs">
                        {bhk  && <span><span className="deal-spec-icon">🛏</span> {bhk}</span>}
                        {sqft && <span><span className="deal-spec-icon">📐</span> {sqft}</span>}
                        {loc  && <span><span className="deal-spec-icon">📍</span> {loc}</span>}
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
            {ads.length > 2 && (
              <button
                type="button"
                className="deals-nav-arrow deals-nav-right"
                onClick={() => scrollTrack(adsRef, 420)}
                aria-label="Next deals"
              >›</button>
            )}
          </div>
        </section>
      )}

      {/* Top Builders Section — Vertical Card Carousel */}
      <section className="section section-sand">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Developers</span>
              <h2>Top Builders</h2>
              <p>Trusted developers curated by MadrasVeedu Admin</p>
            </div>
            <Link to="/builders" className="link-more">View all <ArrowRight size={15} aria-hidden /></Link>
          </div>
          {builders.length === 0 ? (
            <div className="empty-state">
              <p>No builders added yet. Add builders in <strong>MV-Admin → Builders &amp; Developers</strong> to display them here.</p>
            </div>
          ) : (
            <div className="builder-carousel-wrap">
              {builders.length > 4 && (
                <button
                  type="button"
                  className="builder-nav-arrow builder-nav-left"
                  onClick={() => scrollTrack(buildersRef, -260)}
                  aria-label="Previous builders"
                >‹</button>
              )}
              <div className="builder-carousel-track" ref={buildersRef}>
                {builders.map((b) => {
                  const logoSrc = failedLogos[b.id] ? '' : normalizeLogoUrl(b.logo)
                  const areas = b.operatingAreas
                    ? b.operatingAreas.split(',').map(s => s.trim()).filter(Boolean)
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
              {builders.length > 4 && (
                <button
                  type="button"
                  className="builder-nav-arrow builder-nav-right"
                  onClick={() => scrollTrack(buildersRef, 260)}
                  aria-label="Next builders"
                >›</button>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="section container">
        <div className="how-it-works" data-spotlight>
          <div className="hiw-text">
            <span className="eyebrow eyebrow-light">For owners &amp; builders</span>
            <h2>Sell or rent out your property — free</h2>
            <p>List in under 5 minutes from the website or the MadrasVeedu app. Our team reviews every listing so buyers only see genuine properties.</p>
            <Link to="/post-property" className="btn btn-primary btn-lg">Post Property Free <ArrowRight size={17} aria-hidden /></Link>
          </div>
          <ol className="hiw-steps">
            <li><span>1</span><div><strong>Post your property</strong><small>Add details, price and photos</small></div></li>
            <li><span>2</span><div><strong>Admin verification</strong><small>Our team checks and approves it</small></div></li>
            <li><span>3</span><div><strong>Goes live</strong><small>Buyers and tenants contact you directly</small></div></li>
          </ol>
        </div>
      </section>
    </>
  )
}
