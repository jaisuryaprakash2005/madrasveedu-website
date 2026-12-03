import { GoogleAuthProvider, getRedirectResult, signInWithPopup, signInWithRedirect } from 'firebase/auth'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import communityCtaImg from '../assets/community-cta.jpg'
import logo from '../assets/logo.png'
import { ApiError, api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { firebaseAuth } from '../lib/firebase'
import NotificationBell from '../components/NotificationBell'
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Camera,
  Check,
  Compass,
  FileText,
  Film,
  Heart,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  PhoneCall,
  Plus,
  Search,
  Share2,
  UserIcon,
  X,
} from '../components/DetailIcons'
import {
  CHENNAI_LOCALITIES,
  CITIES,
  CITY_LOCALITIES,
  PROPERTY_TYPES,
} from '../lib/constants'

/* ── types ─────────────────────────────────────────────── */
interface CommunityPost {
  id: number
  userId: number
  authorName: string
  authorUsername?: string
  authorAvatar?: string
  authorCity?: string
  title: string
  description: string
  imageUrl: string
  propertyId: number | null
  propertyTitle: string | null
  propertyLocality: string | null
  propertyCity: string | null
  enquiriesCount?: number
  status: string
  createdAt: string
}

interface CommunityPostEnquiry {
  id: number
  postId: number
  userId: number
  parentId?: number | null
  authorName: string
  authorUsername: string
  authorAvatar: string
  message: string
  createdAt: string
}

interface CreatorDetails {
  id: number
  name: string
  username: string
  email: string
  bio: string
  avatarUrl: string
  city: string
  createdAt: string
  postsCount: number
  propertiesCount: number
}

/* ── helpers ───────────────────────────────────────────── */
function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

/* ── Community Post Card ────────────────────────────────── */
function CommunityPostCard({
  post,
  liked,
  saved,
  enquireCount,
  showStatus,
  onLike,
  onToggleSave,
  onOpenCreator,
  onOpenEnquiries,
}: {
  post: CommunityPost
  liked: boolean
  saved: boolean
  enquireCount: number
  showStatus?: boolean
  onLike: () => void
  onToggleSave: () => void
  onOpenCreator: (userId: number) => void
  onOpenEnquiries: (post: CommunityPost) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const short = post.description.length > 180

  const handleShare = async () => {
    const url = `${window.location.origin}/community#post-${post.id}`
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: post.description.slice(0, 100),
          url,
        })
        return
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignored
    }
  }

  return (
    <div className="comm-post-card" id={`post-${post.id}`}>
      {/* Author row */}
      <div className="comm-author-row">
        <button
          type="button"
          className="comm-author-trigger"
          onClick={() => onOpenCreator(post.userId)}
          title={`View ${post.authorName}'s profile`}
        >
          <div className="comm-avatar">
            {post.authorAvatar ? (
              <img src={post.authorAvatar} alt={post.authorName} className="comm-avatar-img" />
            ) : (
              post.authorName?.[0]?.toUpperCase() || <UserIcon size={16} />
            )}
          </div>
          <div className="comm-author-info">
            <span className="comm-author-name">{post.authorName}</span>
            <span className="comm-author-meta">
              {post.authorUsername ? `@${post.authorUsername} · ` : ''}
              {timeAgo(post.createdAt)}
            </span>
          </div>
        </button>
        {showStatus && post.status && (
          <span className={`comm-status-badge comm-status-${post.status}`}>
            {post.status === 'approved' && '✅ Live'}
            {post.status === 'pending' && '⏳ In Review'}
            {post.status === 'rejected' && '❌ Rejected'}
          </span>
        )}
      </div>

      {/* Image */}
      {post.imageUrl && (
        <div className="comm-img-wrap">
          <img
            src={post.imageUrl.startsWith('/uploads/') ? post.imageUrl : post.imageUrl}
            alt={post.title}
            className="comm-img"
            loading="lazy"
          />
        </div>
      )}

      {/* Body */}
      <div className="comm-post-body">
        <h3 className="comm-post-title">{post.title}</h3>
        <p className="comm-post-desc">
          {!short || expanded ? post.description : post.description.slice(0, 180) + '…'}
          {short && (
            <button className="comm-read-more" onClick={() => setExpanded(e => !e)}>
              {expanded ? ' Show less' : ' Read more'}
            </button>
          )}
        </p>

        {/* Linked property */}
        {post.propertyId && post.propertyTitle && (
          <Link to={`/property/${post.propertyId}`} className="comm-linked-property">
            <Building2 size={13} />
            <span>
              {post.propertyTitle}
              {post.propertyLocality && ` · ${post.propertyLocality}, ${post.propertyCity}`}
            </span>
          </Link>
        )}

        {/* Actions */}
        <div className="comm-actions">
          <button className={`comm-action-btn ${liked ? 'liked' : ''}`} onClick={onLike} title={liked ? 'Unlike' : 'Like'}>
            <Heart size={15} fill={liked ? 'currentColor' : 'none'} />
            <span>{liked ? 'Liked' : 'Like'}</span>
          </button>
          <button className="comm-action-btn" onClick={() => onOpenEnquiries(post)} title="Enquire / Comments">
            <MessageCircle size={15} />
            <span>Enquire{enquireCount > 0 ? ` (${enquireCount})` : ''}</span>
          </button>
          <button className="comm-action-btn" onClick={handleShare} title="Share post">
            {copied ? <Check size={14} /> : <Share2 size={14} />}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>
          <button className={`comm-action-btn ${saved ? 'saved' : ''}`} onClick={onToggleSave} title={saved ? 'Unsave post' : 'Save post'}>
            <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Community Explore View (Community Posts Based on Linked Property) ── */
function CommunityExploreView({
  likedIds,
  savedIds,
  enquireCounts,
  onLike,
  onToggleSave,
  onOpenCreator,
  onOpenEnquiries,
}: {
  likedIds: Set<number>
  savedIds: Set<number>
  enquireCounts: Record<number, number>
  onLike: (postId: number) => void
  onToggleSave: (postId: number) => void
  onOpenCreator: (userId: number) => void
  onOpenEnquiries: (post: CommunityPost) => void
}) {
  const [city, setCity] = useState('Chennai')
  const [citySearch, setCitySearch] = useState('')
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false)
  const [locality, setLocality] = useState('')
  const [keyword, setKeyword] = useState('')
  const [listingType, setListingType] = useState<'' | 'sale' | 'rent'>('')
  const [propertyType, setPropertyType] = useState('')
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const [page, setPage] = useState(1)

  const [posts, setPosts] = useState<CommunityPost[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)

  const cityDropdownRef = useRef<HTMLDivElement>(null)

  const filteredCities = citySearch.trim()
    ? CITIES.filter(c => c.toLowerCase().includes(citySearch.trim().toLowerCase()))
    : [...CITIES]

  const localities = city ? (CITY_LOCALITIES[city] ?? []) : CHENNAI_LOCALITIES

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target as Node)) {
        setCityDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('hasProperty', 'true') // Only community posts based on linked property!
    if (city) params.set('city', city)
    if (locality) params.set('locality', locality)
    if (keyword.trim()) params.set('q', keyword.trim())
    if (listingType) params.set('listingType', listingType)
    if (propertyType) params.set('propertyType', propertyType)
    params.set('sort', sort)
    params.set('page', String(page))
    params.set('limit', '12')

    api<{ items: CommunityPost[]; total: number; page: number; pages: number }>(`/community/posts?${params.toString()}`)
      .then(res => {
        setPosts(res.items ?? [])
        setTotal(res.total ?? 0)
        setPages(res.pages ?? 1)
      })
      .catch(() => {
        setPosts([])
        setTotal(0)
        setPages(1)
      })
      .finally(() => setLoading(false))
  }, [city, locality, keyword, listingType, propertyType, sort, page])

  const hasActiveFilters = !!(city !== 'Chennai' || locality || keyword || listingType || propertyType)

  const clearFilters = () => {
    setCity('Chennai')
    setCitySearch('')
    setLocality('')
    setKeyword('')
    setListingType('')
    setPropertyType('')
    setSort('newest')
    setPage(1)
  }

  return (
    <div className="comm-explore-container">
      {/* Search & City Header */}
      <div className="comm-explore-panel">
        <div className="comm-explore-head">
          <div>
            <h2 className="comm-explore-title">Explore Property Stories</h2>
            <p className="comm-explore-subtitle muted">Community posts based on verified linked properties by city and filters</p>
          </div>
          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <X size={13} /> Reset Filters
            </button>
          )}
        </div>

        {/* City and Locality Search Row */}
        <div className="comm-explore-search-grid">
          {/* City Autocomplete Dropdown */}
          <div className="comm-explore-field" ref={cityDropdownRef}>
            <label className="comm-field-label">Linked Property City</label>
            <div className="comm-city-picker-box">
              <input
                type="text"
                className="comm-city-input"
                placeholder="Search City..."
                value={cityDropdownOpen ? citySearch : (city || 'All Cities')}
                onFocus={() => {
                  setCityDropdownOpen(true)
                  setCitySearch('')
                }}
                onChange={(e) => setCitySearch(e.target.value)}
              />
              <span className="comm-city-caret">▾</span>
            </div>
            {cityDropdownOpen && (
              <div className="comm-city-dropdown">
                <button
                  type="button"
                  className={`comm-city-opt ${!city ? 'selected' : ''}`}
                  onClick={() => {
                    setCity('')
                    setLocality('')
                    setCityDropdownOpen(false)
                    setPage(1)
                  }}
                >
                  All Cities
                </button>
                {filteredCities.map(c => (
                  <button
                    key={c}
                    type="button"
                    className={`comm-city-opt ${city === c ? 'selected' : ''}`}
                    onClick={() => {
                      setCity(c)
                      setLocality('')
                      setCityDropdownOpen(false)
                      setPage(1)
                    }}
                  >
                    📍 {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Locality Dropdown */}
          <div className="comm-explore-field">
            <label className="comm-field-label">Locality</label>
            <select
              value={locality}
              onChange={(e) => { setLocality(e.target.value); setPage(1) }}
              className="comm-select"
            >
              <option value="">{city ? `All Localities in ${city}` : 'All Localities'}</option>
              {localities.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          {/* Keyword Search */}
          <div className="comm-explore-field">
            <label className="comm-field-label">Search Post / Property</label>
            <input
              type="text"
              placeholder="e.g. Luxury, Apartment, OMR"
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(1) }}
              className="comm-input"
            />
          </div>
        </div>

        {/* Filter Chips & Controls */}
        <div className="comm-explore-filters">
          {/* Property Type */}
          <div className="comm-filter-row">
            <span className="comm-filter-row-label">Property Type:</span>
            <div className="chip-row">
              <button
                type="button"
                className={`chip ${propertyType === '' ? 'active' : ''}`}
                onClick={() => { setPropertyType(''); setPage(1) }}
              >
                All
              </button>
              {PROPERTY_TYPES.map(t => (
                <button
                  key={t.value}
                  type="button"
                  className={`chip ${propertyType === t.value ? 'active' : ''}`}
                  onClick={() => { setPropertyType(t.value); setPage(1) }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="comm-filter-selectors-row">
            {/* Purpose */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="comm-filter-row-label">Purpose:</span>
              <div className="chip-row">
                <button
                  type="button"
                  className={`chip ${listingType === '' ? 'active' : ''}`}
                  onClick={() => { setListingType(''); setPage(1) }}
                >
                  All
                </button>
                <button
                  type="button"
                  className={`chip ${listingType === 'sale' ? 'active' : ''}`}
                  onClick={() => { setListingType('sale'); setPage(1) }}
                >
                  For Sale
                </button>
                <button
                  type="button"
                  className={`chip ${listingType === 'rent' ? 'active' : ''}`}
                  onClick={() => { setListingType('rent'); setPage(1) }}
                >
                  For Rent
                </button>
              </div>
            </div>

            {/* Sort */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
              <span className="comm-filter-row-label">Sort:</span>
              <select
                value={sort}
                onChange={(e) => { setSort(e.target.value as 'newest' | 'oldest'); setPage(1) }}
                className="comm-select comm-select-sm"
              >
                <option value="newest">Latest Posts</option>
                <option value="oldest">Oldest Posts</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="comm-filter-bar">
        <span style={{ fontWeight: 700, fontSize: '.95rem', color: 'var(--ink)' }}>
          {loading ? 'Searching community posts…' : `${total} community ${total === 1 ? 'post' : 'posts'} linked to properties in ${city || 'Tamil Nadu'}`}
        </span>
      </div>

      {/* Results Grid - Community Posts */}
      {loading ? (
        <div className="comm-post-grid">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="comm-post-card skeleton-card" style={{ height: '320px' }} />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <p>No community posts linked to properties match your search.</p>
          <p className="muted small">Try searching another city/locality or resetting the filters.</p>
          <button type="button" className="btn btn-primary" onClick={clearFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="comm-post-grid">
          {posts.map(p => (
            <CommunityPostCard
              key={p.id}
              post={p}
              liked={likedIds.has(p.id)}
              saved={savedIds.has(p.id)}
              enquireCount={enquireCounts[p.id] ?? p.enquiriesCount ?? 0}
              onLike={() => onLike(p.id)}
              onToggleSave={() => onToggleSave(p.id)}
              onOpenCreator={onOpenCreator}
              onOpenEnquiries={onOpenEnquiries}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="comm-pagination">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn btn-ghost btn-sm">← Prev</button>
          <span>{page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(p => p + 1)} className="btn btn-ghost btn-sm">Next →</button>
        </div>
      )}
    </div>
  )
}

/* ── Google / Gmail helper ───────────────────────────────── */
async function signInWithGooglePopup() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  const cred = await signInWithPopup(firebaseAuth, provider)
  const token = await cred.user.getIdToken()
  return {
    token,
    email: cred.user.email || '',
    name: cred.user.displayName || '',
    avatarUrl: cred.user.photoURL || '',
  }
}

/* ── 1. Community Login Gate (when user is not logged in) ─── */
function CommunityLoginGate() {
  const { openLoginModal, firebaseGoogleLogin } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getRedirectResult(firebaseAuth)
      .then(async (cred) => {
        if (!cred || !active) return
        setBusy(true)
        const token = await cred.user.getIdToken()
        await firebaseGoogleLogin(token, {
          email: cred.user.email || '',
          name: cred.user.displayName || '',
          avatarUrl: cred.user.photoURL || '',
        })
      })
      .catch((err) => {
        if (!active) return
        const msg = err instanceof Error ? err.message : 'Google sign-in failed'
        if (!msg.includes('popup-closed-by-user')) {
          setError(`Google sign-in error: ${msg}`)
        }
      })
      .finally(() => {
        if (active) setBusy(false)
      })
    return () => {
      active = false
    }
  }, [firebaseGoogleLogin])

  const handleGoogleLogin = async () => {
    setBusy(true)
    setError('')
    try {
      const g = await signInWithPopup(firebaseAuth, (() => {
        const p = new GoogleAuthProvider()
        p.setCustomParameters({ prompt: 'select_account' })
        return p
      })())
      const token = await g.user.getIdToken()
      await firebaseGoogleLogin(token, {
        email: g.user.email || '',
        name: g.user.displayName || '',
        avatarUrl: g.user.photoURL || '',
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed'
      if (msg.includes('popup-blocked') || msg.includes('operation-not-supported-in-this-environment')) {
        const provider = new GoogleAuthProvider()
        provider.setCustomParameters({ prompt: 'select_account' })
        await signInWithRedirect(firebaseAuth, provider)
        return
      }
      if (msg.includes('popup-closed-by-user')) {
        setError('')
      } else if (msg.includes('unauthorized-domain')) {
        setError(`Domain "${window.location.hostname}" is not authorized in Firebase Console (Authentication → Settings → Authorized domains).`)
      } else if (msg.includes('operation-not-allowed')) {
        setError('Google Sign-In is not enabled in Firebase Console (Authentication → Sign-in method → Enable Google).')
      } else {
        setError(`Google sign-in error: ${msg}`)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="comm-auth-shell">
      <div className="comm-auth-card">
        <img src={logo} alt="MadrasVeedu" className="comm-auth-logo" />
        <span className="comm-auth-pill">Community</span>
        <h1 className="comm-auth-title">Join MadrasVeedu Community</h1>
        <p className="comm-auth-sub">
          Sign in first to create your community profile, explore verified property stories, and connect with real owners.
        </p>

        <div className="comm-auth-actions">
          <button type="button" className="comm-google-btn" onClick={handleGoogleLogin} disabled={busy}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z" />
            </svg>
            <span>{busy ? 'Connecting…' : 'Continue with Gmail / Google'}</span>
          </button>

          <div className="comm-auth-divider"><span>or</span></div>

          <button type="button" className="btn btn-primary comm-auth-primary-btn" onClick={openLoginModal} disabled={busy}>
            Sign in with Mobile / Website Account
          </button>
        </div>

        {error && <div className="alert alert-error" style={{ marginTop: '14px', textAlign: 'left' }}>{error}</div>}
      </div>
    </div>
  )
}

/* ── 2. Instagram-style Community Profile Setup (with Gmail) ─ */
function CommunityProfileSetup() {
  const { user, updateProfile, uploadAvatar, logout } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)

  const suggestedUsername = (user?.username || (user?.email ? user.email.split('@')[0] : user?.name) || '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24)

  const [name, setName] = useState(user?.name || '')
  const [username, setUsername] = useState(suggestedUsername)
  const [email, setEmail] = useState(user?.email || '')
  const [city, setCity] = useState(user?.city || 'Chennai')
  const [bio, setBio] = useState(user?.bio || '')
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [gmailBusy, setGmailBusy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [gmailNote, setGmailNote] = useState('')
  const [uidStatus, setUidStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')

  useEffect(() => {
    const clean = username.trim().replace(/^@+/, '').toLowerCase()
    if (!clean || clean.length < 3) {
      setUidStatus('idle')
      return
    }
    setUidStatus('checking')
    const timer = setTimeout(() => {
      api<{ available: boolean }>(`/auth/check-username?username=${encodeURIComponent(clean)}`)
        .then(r => setUidStatus(r.available ? 'available' : 'taken'))
        .catch(() => setUidStatus('idle'))
    }, 300)
    return () => clearTimeout(timer)
  }, [username])

  const handleLinkGmail = async () => {
    setGmailBusy(true)
    setError('')
    setGmailNote('')
    try {
      const g = await signInWithGooglePopup()
      if (g.email) setEmail(g.email)
      if (g.name && !name.trim()) setName(g.name)
      if (g.avatarUrl && !avatarUrl) setAvatarUrl(g.avatarUrl)
      if (!username && g.email) {
        setUsername(g.email.split('@')[0].toLowerCase().replace(/[^a-z0-9._]/g, '_').slice(0, 24))
      }
      setGmailNote(g.email ? `Connected Gmail: ${g.email}` : 'Google account connected!')
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      if (msg.includes('unauthorized-domain')) {
        setError(`Domain "${window.location.hostname}" is not authorized in Firebase Console (Authorized domains). You can still type your Gmail below.`)
      } else if (msg.includes('operation-not-allowed')) {
        setError('Google Sign-In is not enabled in Firebase Console (Sign-in method → Google). You can still type your Gmail below.')
      } else if (!msg.includes('popup-closed-by-user')) {
        setGmailNote('You can enter your Gmail address directly below.')
      }
    } finally {
      setGmailBusy(false)
    }
  }

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingAvatar(true)
    setError('')
    try {
      const url = await uploadAvatar(file)
      setAvatarUrl(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload profile photo')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const cleanUser = username.trim().replace(/^@+/, '').toLowerCase()
    if (!name.trim()) { setError('Please enter your full name.'); return }
    if (!cleanUser) { setError('Please choose a community username.'); return }
    if (!email.trim()) { setError('Please enter or connect your Gmail / email address.'); return }

    setBusy(true)
    setError('')
    try {
      await updateProfile({
        name: name.trim(),
        username: cleanUser,
        ...(user?.email ? {} : { email: email.trim() }),
        city: city.trim() || 'Chennai',
        bio: bio.trim(),
        avatarUrl,
        communityOnboarded: true,
      })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create community profile')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="comm-auth-shell">
      <div className="comm-auth-topbar">
        <Link to="/" className="comm-topbar-home">
          <ArrowLeft size={15} /> Back to MadrasVeedu
        </Link>
        <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>Sign Out</button>
      </div>

      <div className="comm-setup-card">
        <div className="comm-setup-head">
          <img src={logo} alt="MadrasVeedu" className="comm-auth-logo" />
          <span className="comm-auth-pill">Instagram-Style Profile Setup</span>
          <h1 className="comm-setup-title">Create Your Community Profile</h1>
          <p className="comm-setup-sub">
            Connect your Gmail and set up your handle, photo &amp; bio before entering the community.
          </p>
        </div>

        {/* Connect Gmail button (only if user does not already have a signed-in email) */}
        {!user?.email && (
          <button type="button" className="comm-google-btn" onClick={handleLinkGmail} disabled={gmailBusy}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z" />
            </svg>
            <span>{gmailBusy ? 'Connecting Gmail…' : 'Connect with Gmail'}</span>
          </button>
        )}
        {gmailNote && <p className="comm-gmail-note">{gmailNote}</p>}

        <form className="comm-setup-form" onSubmit={handleSubmit}>
          {/* Avatar picker */}
          <div className="comm-setup-avatar-row">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={handleAvatarPick}
            />
            <button
              type="button"
              className="comm-setup-avatar-btn"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingAvatar}
              title="Upload profile photo"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={name || 'Avatar'} className="comm-setup-avatar-img" />
              ) : (
                <span className="comm-setup-avatar-initial">{(name || user?.name || 'M')[0].toUpperCase()}</span>
              )}
              <span className="comm-setup-avatar-cam">
                <Camera size={14} />
              </span>
            </button>
            <div className="comm-setup-avatar-meta">
              <strong>{uploadingAvatar ? 'Uploading photo…' : 'Profile Photo'}</strong>
              <span>Tap to upload a clear headshot or home avatar</span>
            </div>
          </div>

          <div className="comm-setup-grid">
            <div className="comm-setup-field">
              <label className="comm-field-label">Unique User ID *</label>
              <div className="comm-username-wrap">
                <span className="comm-username-at">@</span>
                <input
                  type="text"
                  className="comm-username-input"
                  value={username}
                  onChange={e => setUsername(e.target.value.replace(/[^a-zA-Z0-9._]/g, ''))}
                  placeholder="your.userid"
                  maxLength={30}
                  minLength={3}
                  required
                />
              </div>
              {uidStatus === 'checking' && <span className="comm-uid-hint">Checking availability…</span>}
              {uidStatus === 'available' && <span className="comm-uid-hint ok">✓ User ID available</span>}
              {uidStatus === 'taken' && <span className="comm-uid-hint err">✕ User ID already taken</span>}
            </div>

            <div className="comm-setup-field">
              <label className="comm-field-label">Full Name *</label>
              <input
                type="text"
                className="comm-input"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your full name"
                maxLength={80}
                required
              />
            </div>

            <div className="comm-setup-field">
              <label className="comm-field-label">Gmail / Email Address *</label>
              <input
                type="email"
                className="comm-input"
                value={email}
                onChange={e => { if (!user?.email) setEmail(e.target.value) }}
                placeholder="yourname@gmail.com"
                readOnly={!!user?.email}
                disabled={!!user?.email}
                required
              />
              {user?.email && (
                <span className="comm-uid-hint">🔒 Locked to your signed-in Gmail</span>
              )}
            </div>

            <div className="comm-setup-field">
              <label className="comm-field-label">City</label>
              <select className="comm-select" value={city} onChange={e => setCity(e.target.value)}>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="comm-setup-field">
            <label className="comm-field-label">Bio (About You)</label>
            <textarea
              className="comm-textarea"
              rows={3}
              maxLength={240}
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="e.g. Property owner in OMR · Sharing Chennai home & neighbourhood tips"
            />
            <span className="comm-bio-count">{bio.length}/240</span>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary comm-setup-submit" disabled={busy || uploadingAvatar}>
            {busy ? 'Creating Profile…' : 'Complete Profile & Enter Community →'}
          </button>
        </form>
      </div>
    </div>
  )
}

/* ── 3. Edit Profile Modal (from right-corner profile icon) ─ */
function CommunityEditProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, updateProfile, uploadAvatar, logout } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [city, setCity] = useState('Chennai')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (open && user) {
      setName(user.name || '')
      setUsername(user.username || '')
      setEmail(user.email || '')
      setCity(user.city || 'Chennai')
      setBio(user.bio || '')
      setAvatarUrl(user.avatarUrl || '')
      setError('')
      setSaved(false)
    }
  }, [open, user])

  if (!open || !user) return null

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingAvatar(true)
    setError('')
    try {
      const url = await uploadAvatar(file)
      setAvatarUrl(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload photo')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSaved(false)
    try {
      await updateProfile({
        name: name.trim(),
        username: username.trim().replace(/^@+/, '').toLowerCase(),
        ...(user.email ? {} : { email: email.trim() }),
        city: city.trim() || 'Chennai',
        bio: bio.trim(),
        avatarUrl,
        communityOnboarded: true,
      })
      setSaved(true)
      setTimeout(() => onClose(), 700)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update profile')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="comm-modal-overlay" onClick={onClose}>
      <div className="comm-modal-dialog comm-edit-profile-modal" onClick={e => e.stopPropagation()}>
        <button type="button" className="comm-modal-close" onClick={onClose} title="Close">
          <X size={16} />
        </button>

        <div className="comm-ep-header">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            style={{ display: 'none' }}
            onChange={handleAvatarPick}
          />
          <button
            type="button"
            className="comm-setup-avatar-btn"
            onClick={() => fileRef.current?.click()}
            disabled={uploadingAvatar}
            title="Change profile photo"
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt={name} className="comm-setup-avatar-img" />
            ) : (
              <span className="comm-setup-avatar-initial">{(name || 'M')[0].toUpperCase()}</span>
            )}
            <span className="comm-setup-avatar-cam"><Camera size={14} /></span>
          </button>
          <div>
            <h3 className="comm-ep-title">{name || user.name}</h3>
            <div className="comm-ep-meta">
              {username && <span>@{username}</span>}
              <span><MapPin size={12} /> {city}</span>
              {user.phone && <span>+91 {user.phone}</span>}
            </div>
          </div>
        </div>

        <form className="comm-setup-form" onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
          <div className="comm-setup-grid">
            <div className="comm-setup-field">
              <label className="comm-field-label">Full Name *</label>
              <input type="text" className="comm-input" value={name} onChange={e => setName(e.target.value)} required />
            </div>

            <div className="comm-setup-field">
              <label className="comm-field-label">Username</label>
              <div className="comm-username-wrap">
                <span className="comm-username-at">@</span>
                <input
                  type="text"
                  className="comm-username-input"
                  value={username}
                  onChange={e => setUsername(e.target.value.replace(/[^a-zA-Z0-9._]/g, ''))}
                  maxLength={30}
                />
              </div>
            </div>

            <div className="comm-setup-field">
              <label className="comm-field-label"><Mail size={12} /> Gmail / Email</label>
              <input
                type="email"
                className="comm-input"
                value={email}
                onChange={e => { if (!user.email) setEmail(e.target.value) }}
                placeholder="yourname@gmail.com"
                readOnly={!!user.email}
                disabled={!!user.email}
              />
              {user.email && (
                <span className="comm-uid-hint">🔒 Email cannot be changed</span>
              )}
            </div>

            <div className="comm-setup-field">
              <label className="comm-field-label">City</label>
              <select className="comm-select" value={city} onChange={e => setCity(e.target.value)}>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="comm-setup-field">
            <label className="comm-field-label">Bio</label>
            <textarea
              className="comm-textarea"
              rows={3}
              maxLength={240}
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="Tell the community about yourself…"
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {saved && <div className="alert alert-success">Profile updated!</div>}

          <div className="comm-ep-footer">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { onClose(); logout() }}>
              Sign Out
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy || uploadingAvatar}>
              {busy ? 'Saving…' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ── 4. Content Creator Details Popup Modal ──────────────── */
function CreatorProfileModal({
  userId,
  onClose,
  onViewPosts,
  onViewProperties,
}: {
  userId: number | null
  onClose: () => void
  onViewPosts: (userId: number, name: string) => void
  onViewProperties: (userId: number, name: string) => void
}) {
  const { user } = useAuth()
  const [creator, setCreator] = useState<CreatorDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [phoneInput, setPhoneInput] = useState('')
  const [cbBusy, setCbBusy] = useState(false)
  const [cbSent, setCbSent] = useState(false)
  const [cbError, setCbError] = useState('')

  useEffect(() => {
    if (!userId) return
    setLoading(true)
    setError('')
    setCreator(null)
    setCbSent(false)
    setCbError('')
    setPhoneInput(user?.phone || '')
    api<{ creator: CreatorDetails }>(`/community/creators/${userId}`)
      .then(res => setCreator(res.creator))
      .catch(() => setError('Could not load creator details.'))
      .finally(() => setLoading(false))
  }, [userId, user?.phone])

  if (!userId) return null

  const handleCallback = async () => {
    if (!creator) return
    setCbBusy(true)
    setCbError('')
    try {
      await api(`/community/creators/${creator.id}/callback`, {
        method: 'POST',
        body: {
          phone: phoneInput.trim(),
          message: `Callback requested from Community profile (@${user?.username || user?.name || 'member'})`,
        },
      })
      setCbSent(true)
    } catch (err) {
      setCbError(err instanceof ApiError ? err.message : 'Could not send callback request.')
    } finally {
      setCbBusy(false)
    }
  }

  return (
    <div className="comm-modal-overlay" onClick={onClose}>
      <div className="comm-modal-dialog comm-creator-modal" onClick={e => e.stopPropagation()}>
        <button type="button" className="comm-modal-close" onClick={onClose} title="Close">
          <X size={16} />
        </button>

        {loading ? (
          <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--muted)' }}>
            Loading creator profile…
          </div>
        ) : error || !creator ? (
          <div style={{ padding: '24px 0', textAlign: 'center' }}>
            <p className="muted">{error || 'Creator not found.'}</p>
          </div>
        ) : (
          <>
            <div className="comm-creator-head">
              <div className="comm-creator-avatar">
                {creator.avatarUrl ? (
                  <img src={creator.avatarUrl} alt={creator.name} className="comm-setup-avatar-img" />
                ) : (
                  <span>{creator.name?.[0]?.toUpperCase() || <UserIcon size={24} />}</span>
                )}
              </div>
              <div className="comm-creator-info">
                <h3 className="comm-ep-title">{creator.name}</h3>
                <div className="comm-ep-meta">
                  {creator.username && <span>@{creator.username}</span>}
                  {creator.city && <span><MapPin size={12} /> {creator.city}</span>}
                </div>
              </div>
            </div>

            {creator.email && (
              <div className="comm-creator-email">
                <Mail size={14} />
                <a href={`mailto:${creator.email}`}>{creator.email}</a>
              </div>
            )}

            <div className="comm-creator-bio-box">
              <span className="comm-field-label">Bio</span>
              <p className="comm-creator-bio">
                {creator.bio ? creator.bio : 'No bio added yet.'}
              </p>
            </div>

            <div className="comm-creator-stats">
              <button
                type="button"
                className="comm-creator-stat"
                onClick={() => onViewPosts(creator.id, creator.name)}
                style={{
                  background: 'transparent',
                  border: '1px solid transparent',
                  borderRadius: '10px',
                  padding: '6px 8px',
                  cursor: 'pointer',
                  transition: 'background .15s, border-color .15s',
                }}
                title={`View community posts by ${creator.name}`}
              >
                <strong style={{ color: 'var(--red)' }}>{creator.postsCount}</strong>
                <span style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}>Community Posts</span>
              </button>
              <button
                type="button"
                className="comm-creator-stat"
                onClick={() => onViewProperties(creator.id, creator.name)}
                style={{
                  background: 'transparent',
                  border: '1px solid transparent',
                  borderRadius: '10px',
                  padding: '6px 8px',
                  cursor: 'pointer',
                  transition: 'background .15s, border-color .15s',
                }}
                title={`View properties listed by ${creator.name}`}
              >
                <strong style={{ color: 'var(--red)' }}>{creator.propertiesCount}</strong>
                <span style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}>Listed Properties</span>
              </button>
              <div className="comm-creator-stat">
                <strong>{new Date(creator.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</strong>
                <span>Member Since</span>
              </div>
            </div>

            <div className="comm-callback-box">
              {cbSent ? (
                <div className="alert alert-success" style={{ margin: 0 }}>
                  ✓ Callback request sent! Your details are now in {creator.name.split(' ')[0]}&apos;s Enquiries section.
                </div>
              ) : (
                <>
                  {!user?.phone && (
                    <input
                      type="tel"
                      className="comm-input"
                      placeholder="Your phone number (optional if email is linked)"
                      value={phoneInput}
                      onChange={e => setPhoneInput(e.target.value)}
                      maxLength={15}
                    />
                  )}
                  {cbError && <div className="alert alert-error">{cbError}</div>}
                  <button
                    type="button"
                    className="btn btn-primary comm-callback-btn"
                    onClick={handleCallback}
                    disabled={cbBusy}
                  >
                    <PhoneCall size={16} />
                    <span>{cbBusy ? 'Sending Request…' : 'Callback'}</span>
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ── 5. Post Enquiries / Comments Modal ───────────────────── */
function PostEnquiriesModal({
  post,
  onClose,
  onCountChange,
}: {
  post: CommunityPost | null
  onClose: () => void
  onCountChange: (postId: number, count: number) => void
}) {
  const { user, openLoginModal } = useAuth()
  const [items, setItems] = useState<CommunityPostEnquiry[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [replyingTo, setReplyingTo] = useState<number | null>(null)
  const [replyText, setReplyText] = useState('')
  const [replyBusy, setReplyBusy] = useState(false)
  const [clearingAll, setClearingAll] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!post) return
    setLoading(true)
    setError('')
    setMessage('')
    setReplyingTo(null)
    setReplyText('')
    api<{ items: CommunityPostEnquiry[] }>(`/community/posts/${post.id}/enquiries`)
      .then(res => {
        const list = res.items ?? []
        setItems(list)
        onCountChange(post.id, list.filter(i => !i.parentId).length)
      })
      .catch(() => setError('Could not load comments.'))
      .finally(() => setLoading(false))
  }, [post?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!post) return null

  const isCreator = user?.id === post.userId
  const topComments = items.filter(i => !i.parentId)
  const repliesByParent = items.reduce<Record<number, CommunityPostEnquiry[]>>((acc, item) => {
    if (item.parentId) {
      if (!acc[item.parentId]) acc[item.parentId] = []
      acc[item.parentId].push(item)
    }
    return acc
  }, {})

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) {
      openLoginModal()
      return
    }
    const text = message.trim()
    if (!text) return
    setSubmitting(true)
    setError('')
    try {
      const res = await api<{ item: CommunityPostEnquiry | null }>(`/community/posts/${post.id}/enquiries`, {
        method: 'POST',
        body: { message: text },
      })
      if (res.item) {
        const next = [res.item, ...items]
        setItems(next)
        onCountChange(post.id, next.filter(i => !i.parentId).length)
      }
      setMessage('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not post comment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReplySubmit = async (e: FormEvent, parentId: number) => {
    e.preventDefault()
    if (!isCreator) return
    const text = replyText.trim()
    if (!text) return
    setReplyBusy(true)
    setError('')
    try {
      const res = await api<{ item: CommunityPostEnquiry | null }>(`/community/posts/${post.id}/enquiries`, {
        method: 'POST',
        body: { message: text, parentId },
      })
      if (res.item) {
        setItems(prev => [...prev, res.item!])
      }
      setReplyText('')
      setReplyingTo(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not post reply')
    } finally {
      setReplyBusy(false)
    }
  }

  const handleDeleteOne = async (enquiryId: number) => {
    try {
      await api(`/community/posts/${post.id}/enquiries/${enquiryId}`, { method: 'DELETE' })
      const next = items.filter(i => i.id !== enquiryId && i.parentId !== enquiryId)
      setItems(next)
      onCountChange(post.id, next.filter(i => !i.parentId).length)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete comment')
    }
  }

  const handleDeleteAll = async () => {
    if (!isCreator) return
    setClearingAll(true)
    setError('')
    try {
      await api(`/community/posts/${post.id}/enquiries`, { method: 'DELETE' })
      setItems([])
      onCountChange(post.id, 0)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete all comments')
    } finally {
      setClearingAll(false)
    }
  }

  const headingTarget = post.propertyTitle || post.title

  return (
    <div className="comm-modal-overlay" onClick={onClose}>
      <div className="comm-modal-dialog comm-ig-modal" onClick={e => e.stopPropagation()}>
        {/* Clean Heading Bar (no user details) */}
        <div className="comm-ig-header">
          <h3 className="comm-ig-heading">Comment for {headingTarget}</h3>
          <div className="comm-ig-header-actions">
            {isCreator && items.length > 0 && (
              <button
                type="button"
                className="comm-ig-clear-btn"
                onClick={handleDeleteAll}
                disabled={clearingAll}
              >
                {clearingAll ? 'Clearing…' : 'Delete All'}
              </button>
            )}
            <button type="button" className="comm-ig-close-btn" onClick={onClose} title="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Instagram-style Comments List */}
        <div className="comm-ig-list">
          {error && <div className="alert alert-error" style={{ margin: '8px 16px' }}>{error}</div>}

          {loading ? (
            <p className="muted small" style={{ textAlign: 'center', padding: '24px 16px' }}>Loading comments…</p>
          ) : topComments.length === 0 ? (
            <div className="comm-ig-empty">
              <strong>No comments yet</strong>
              <span>Start the conversation on this property.</span>
            </div>
          ) : (
            topComments.map(c => {
              const canDelete = user?.id === c.userId || isCreator
              const replies = repliesByParent[c.id] ?? []
              return (
                <div key={c.id} className="comm-ig-thread">
                  <div className="comm-ig-row">
                    <div className="comm-ig-avatar">
                      {c.authorAvatar ? (
                        <img src={c.authorAvatar} alt={c.authorName} className="comm-setup-avatar-img" />
                      ) : (
                        <span>{c.authorName?.[0]?.toUpperCase() || <UserIcon size={14} />}</span>
                      )}
                    </div>
                    <div className="comm-ig-content">
                      <p className="comm-ig-text">
                        <strong className="comm-ig-user">{c.authorUsername || c.authorName}</strong>{' '}
                        {c.message}
                      </p>
                      <div className="comm-ig-submeta">
                        <span>{timeAgo(c.createdAt)}</span>
                        {isCreator && (
                          <button
                            type="button"
                            className="comm-ig-reply-link"
                            onClick={() => {
                              setReplyingTo(replyingTo === c.id ? null : c.id)
                              setReplyText('')
                            }}
                          >
                            {replyingTo === c.id ? 'Cancel' : 'Reply'}
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="comm-ig-del-link"
                            onClick={() => handleDeleteOne(c.id)}
                            title={user?.id === c.userId ? 'Delete your comment' : 'Delete comment (Creator)'}
                          >
                            Delete
                          </button>
                        )}
                      </div>

                      {/* Owner inline reply form */}
                      {isCreator && replyingTo === c.id && (
                        <form className="comm-ig-reply-form" onSubmit={e => handleReplySubmit(e, c.id)}>
                          <input
                            type="text"
                            className="comm-ig-reply-input"
                            placeholder={`Reply to ${c.authorUsername || c.authorName}…`}
                            value={replyText}
                            onChange={e => setReplyText(e.target.value)}
                            maxLength={1000}
                            autoFocus
                            required
                          />
                          <button type="submit" className="comm-ig-post-btn" disabled={replyBusy || !replyText.trim()}>
                            {replyBusy ? '…' : 'Reply'}
                          </button>
                        </form>
                      )}

                      {/* Owner replies */}
                      {replies.length > 0 && (
                        <div className="comm-ig-replies">
                          {replies.map(r => (
                            <div key={r.id} className="comm-ig-reply-row">
                              <div className="comm-ig-avatar-sm">
                                {r.authorAvatar ? (
                                  <img src={r.authorAvatar} alt={r.authorName} className="comm-setup-avatar-img" />
                                ) : (
                                  <span>{r.authorName?.[0]?.toUpperCase() || <UserIcon size={12} />}</span>
                                )}
                              </div>
                              <div className="comm-ig-content">
                                <p className="comm-ig-text">
                                  <strong className="comm-ig-user">{r.authorUsername || r.authorName}</strong>
                                  <span className="comm-ig-owner-badge">Owner</span>{' '}
                                  {r.message}
                                </p>
                                <div className="comm-ig-submeta">
                                  <span>{timeAgo(r.createdAt)}</span>
                                  {(user?.id === r.userId || isCreator) && (
                                    <button
                                      type="button"
                                      className="comm-ig-del-link"
                                      onClick={() => handleDeleteOne(r.id)}
                                    >
                                      Delete
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Sticky Bottom Instagram-style Comment Composer */}
        <form className="comm-ig-composer" onSubmit={handleSubmit}>
          <div className="comm-ig-avatar-sm">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="comm-setup-avatar-img" />
            ) : (
              <span>{user?.name?.[0]?.toUpperCase() || <UserIcon size={13} />}</span>
            )}
          </div>
          <input
            type="text"
            className="comm-ig-input"
            placeholder="Add a comment…"
            value={message}
            onChange={e => setMessage(e.target.value)}
            maxLength={1000}
            required
          />
          <button
            type="submit"
            className="comm-ig-post-btn"
            disabled={submitting || !message.trim()}
          >
            {submitting ? '…' : 'Post'}
          </button>
        </form>
      </div>
    </div>
  )
}

/* ── Main Page ──────────────────────────────────────────── */
const REQUIRE_COMMUNITY_AUTH = false

export default function Community() {
  const navigate = useNavigate()
  const { user, loading: authLoading, openLoginModal } = useAuth()

  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'my-posts' | 'saved' | 'liked'>('home')
  const [posts, setPosts]      = useState<CommunityPost[]>([])
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set())
  const [likedIds, setLikedIds] = useState<Set<number>>(new Set())
  const [loading, setLoading]  = useState(true)
  const [page, setPage]        = useState(1)
  const [pages, setPages]      = useState(1)
  const [sort, setSort]        = useState<'newest' | 'oldest'>('newest')
  const [showNoPropModal, setShowNoPropModal] = useState(false)
  const [checkingProps, setCheckingProps]     = useState(false)
  const [editProfileOpen, setEditProfileOpen] = useState(false)
  const [creatorModalUserId, setCreatorModalUserId] = useState<number | null>(null)
  const [filterUser, setFilterUser] = useState<{ id: number; name: string } | null>(null)
  const [enquirePost, setEnquirePost] = useState<CommunityPost | null>(null)
  const [enquireCounts, setEnquireCounts] = useState<Record<number, number>>({})
  const [userSearch, setUserSearch] = useState('')
  const [userResults, setUserResults] = useState<
    Array<{ id: number; name: string; username: string; avatarUrl: string; city: string; bio: string; postCount: number }>
  >([])
  const [userSearching, setUserSearching] = useState(false)
  const feedRef                = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const q = userSearch.trim()
    if (!q) {
      setUserResults([])
      setUserSearching(false)
      return
    }
    setUserSearching(true)
    const timer = window.setTimeout(() => {
      api<{
        items: Array<{ id: number; name: string; username: string; avatarUrl: string; city: string; bio: string; postCount: number }>
      }>(`/community/users?q=${encodeURIComponent(q)}`)
        .then(r => setUserResults(r.items ?? []))
        .catch(() => setUserResults([]))
        .finally(() => setUserSearching(false))
    }, 200)
    return () => window.clearTimeout(timer)
  }, [userSearch])

  /* Load saved & liked post IDs whenever user is logged in */
  useEffect(() => {
    if (user) {
      api<{ ids: number[] }>('/community/saved-ids')
        .then(r => setSavedIds(new Set(r.ids ?? [])))
        .catch(() => {})
      api<{ ids: number[] }>('/community/liked-ids')
        .then(r => setLikedIds(new Set(r.ids ?? [])))
        .catch(() => {})
    } else {
      setSavedIds(new Set())
      setLikedIds(new Set())
    }
  }, [user])

  /* Load posts based on activeTab */
  useEffect(() => {
    if (activeTab === 'explore') return

    setLoading(true)
    if (activeTab === 'home') {
      const qs = new URLSearchParams({ page: String(page), sort, limit: '12' })
      if (filterUser) qs.set('userId', String(filterUser.id))
      api<{ items: CommunityPost[]; pages: number }>(`/community/posts?${qs.toString()}`)
        .then(r => { setPosts(r.items ?? []); setPages(r.pages ?? 1) })
        .catch(() => setPosts([]))
        .finally(() => setLoading(false))
    } else if (activeTab === 'my-posts') {
      if (!user) {
        setPosts([])
        setLoading(false)
        return
      }
      api<{ items: CommunityPost[] }>('/community/posts/my')
        .then(r => { setPosts(r.items ?? []); setPages(1) })
        .catch(() => setPosts([]))
        .finally(() => setLoading(false))
    } else if (activeTab === 'saved') {
      if (!user) {
        setPosts([])
        setLoading(false)
        return
      }
      api<{ items: CommunityPost[] }>('/community/posts/saved')
        .then(r => { setPosts(r.items ?? []); setPages(1) })
        .catch(() => setPosts([]))
        .finally(() => setLoading(false))
    } else if (activeTab === 'liked') {
      if (!user) {
        setPosts([])
        setLoading(false)
        return
      }
      api<{ items: CommunityPost[] }>('/community/posts/liked')
        .then(r => { setPosts(r.items ?? []); setPages(1) })
        .catch(() => setPosts([]))
        .finally(() => setLoading(false))
    }
  }, [activeTab, page, sort, user, filterUser])

  async function handleCreatePost() {
    if (!user) {
      openLoginModal()
      return
    }
    setCheckingProps(true)
    try {
      const res = await api<{ items: Array<{ id: number }> }>('/my/properties')
      const count = res.items?.length ?? 0
      if (count === 0) {
        setShowNoPropModal(true)
      } else {
        navigate('/community/create')
      }
    } catch {
      navigate('/community/create')
    } finally {
      setCheckingProps(false)
    }
  }

  function handleTabChange(tab: 'home' | 'explore' | 'my-posts' | 'saved' | 'liked') {
    if ((tab === 'my-posts' || tab === 'saved' || tab === 'liked') && !user) {
      openLoginModal()
      return
    }
    setActiveTab(tab)
    setPage(1)
    feedRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  async function handleToggleLike(postId: number) {
    if (!user) {
      openLoginModal()
      return
    }
    const isCurrentlyLiked = likedIds.has(postId)
    setLikedIds(prev => {
      const next = new Set(prev)
      if (isCurrentlyLiked) next.delete(postId)
      else next.add(postId)
      return next
    })

    if (activeTab === 'liked' && isCurrentlyLiked) {
      setPosts(prev => prev.filter(p => p.id !== postId))
    }

    try {
      if (isCurrentlyLiked) {
        await api(`/community/posts/${postId}/like`, { method: 'DELETE' })
      } else {
        await api(`/community/posts/${postId}/like`, { method: 'POST' })
      }
    } catch {
      setLikedIds(prev => {
        const next = new Set(prev)
        if (isCurrentlyLiked) next.add(postId)
        else next.delete(postId)
        return next
      })
    }
  }

  async function handleToggleSave(postId: number) {
    if (!user) {
      openLoginModal()
      return
    }
    const isCurrentlySaved = savedIds.has(postId)
    setSavedIds(prev => {
      const next = new Set(prev)
      if (isCurrentlySaved) next.delete(postId)
      else next.add(postId)
      return next
    })

    if (activeTab === 'saved' && isCurrentlySaved) {
      setPosts(prev => prev.filter(p => p.id !== postId))
    }

    try {
      if (isCurrentlySaved) {
        await api(`/community/posts/${postId}/save`, { method: 'DELETE' })
      } else {
        await api(`/community/posts/${postId}/save`, { method: 'POST' })
      }
    } catch {
      // Revert if error
      setSavedIds(prev => {
        const next = new Set(prev)
        if (isCurrentlySaved) next.add(postId)
        else next.delete(postId)
        return next
      })
    }
  }

  if (authLoading) {
    return <div className="page-loading">Loading Community…</div>
  }

  if (REQUIRE_COMMUNITY_AUTH && !user) {
    return <CommunityLoginGate />
  }

  if (REQUIRE_COMMUNITY_AUTH && user && !user.communityOnboarded) {
    return <CommunityProfileSetup />
  }

  return (
    <div className="comm-page">

      {/* ── Community Top Bar (main navbar hidden) ───── */}
      <header className="comm-topbar">
        <div className="comm-topbar-left">
          <Link to="/" className="comm-topbar-brand" title="Back to MadrasVeedu">
            <img src={logo} alt="MadrasVeedu" className="comm-topbar-logo" />
            <span className="comm-topbar-badge">Community</span>
          </Link>
        </div>

        <div className="comm-topbar-right">
          {user ? (
            <>
              <NotificationBell scope="community" onOpenProfile={(uid) => setCreatorModalUserId(uid)} />
              <button
                type="button"
                className="comm-profile-corner-btn"
                onClick={() => setEditProfileOpen(true)}
                title="Edit Profile & Info"
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="comm-profile-corner-avatar" />
                ) : (
                  <span className="comm-profile-corner-initial">
                    {user.name?.[0]?.toUpperCase() || <UserIcon size={16} />}
                  </span>
                )}
                <span className="comm-profile-corner-info">
                  <span className="comm-profile-corner-name">{user.name}</span>
                  {user.username && <span className="comm-profile-corner-handle">@{user.username}</span>}
                </span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={openLoginModal}
            >
              Sign in
            </button>
          )}
        </div>
      </header>

      {/* ── Hero Banner ───────────────────────────────── */}
      <div className="comm-hero">
        <div className="comm-hero-overlay" />
        <div className="comm-hero-content">
          <h1 className="comm-hero-title">
            <span style={{ color: 'var(--red)' }}>MadrasVeedu</span> Community
          </h1>
          <p className="comm-hero-sub">Share your property experience. Connect with real owners.</p>
          <p className="comm-hero-desc">Read community posts, tips and real estate stories from Chennai!</p>
          <button
            className="btn btn-primary comm-join-btn"
            onClick={() => { if (!user) openLoginModal(); else feedRef.current?.scrollIntoView({ behavior: 'smooth' }) }}
          >
            Join Our Community →
          </button>
        </div>
      </div>

      {/* ── Mobile Quick Nav Bar (visible <= 860px) ───── */}
      <nav className="comm-mobile-nav" aria-label="Community navigation">
        <button
          type="button"
          className={`comm-mobile-pill ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => handleTabChange('home')}
        >
          <Home size={15} /> Home
        </button>
        <button
          type="button"
          className={`comm-mobile-pill ${activeTab === 'explore' ? 'active' : ''}`}
          onClick={() => handleTabChange('explore')}
        >
          <Compass size={15} /> Explore
        </button>
        <button
          type="button"
          className="comm-mobile-pill"
          onClick={() => navigate('/properties?sort=newest')}
        >
          <Film size={15} /> Reels
        </button>
        <button
          type="button"
          className={`comm-mobile-pill ${activeTab === 'saved' ? 'active' : ''}`}
          onClick={() => handleTabChange('saved')}
        >
          <Bookmark size={15} /> Saved
        </button>
        <button
          type="button"
          className={`comm-mobile-pill ${activeTab === 'my-posts' ? 'active' : ''}`}
          onClick={() => handleTabChange('my-posts')}
        >
          <FileText size={15} /> My Posts
        </button>
        <button
          type="button"
          className={`comm-mobile-pill ${activeTab === 'liked' ? 'active' : ''}`}
          onClick={() => handleTabChange('liked')}
        >
          <Heart size={15} /> Like
        </button>
        <button
          type="button"
          className="comm-mobile-pill comm-mobile-create"
          onClick={handleCreatePost}
          disabled={checkingProps}
        >
          <Plus size={15} /> Create
        </button>
      </nav>

      {/* ── 3-column layout ───────────────────────────── */}
      <div className="comm-layout">

        {/* ── Left Sidebar ───────────────────────────── */}
        <aside className="comm-sidebar-left">
          <nav className="comm-sidenav">
            <button
              className={`comm-sidenav-item ${activeTab === 'home' ? 'active' : ''}`}
              onClick={() => handleTabChange('home')}
            >
              <span className="comm-sidenav-icon"><Home size={18} /></span>
              <span>Home</span>
            </button>
            <button
              className={`comm-sidenav-item ${activeTab === 'explore' ? 'active' : ''}`}
              onClick={() => handleTabChange('explore')}
            >
              <span className="comm-sidenav-icon"><Compass size={18} /></span>
              <span>Explore</span>
            </button>
            <button
              className="comm-sidenav-item"
              onClick={() => navigate('/properties?sort=newest')}
            >
              <span className="comm-sidenav-icon"><Film size={18} /></span>
              <span>Reels</span>
            </button>
            <button
              className={`comm-sidenav-item ${activeTab === 'saved' ? 'active' : ''}`}
              onClick={() => handleTabChange('saved')}
            >
              <span className="comm-sidenav-icon"><Bookmark size={18} /></span>
              <span>Saved</span>
            </button>
            <button
              className={`comm-sidenav-item ${activeTab === 'my-posts' ? 'active' : ''}`}
              onClick={() => handleTabChange('my-posts')}
            >
              <span className="comm-sidenav-icon"><FileText size={18} /></span>
              <span>My Posts</span>
            </button>
            <button
              className={`comm-sidenav-item ${activeTab === 'liked' ? 'active' : ''}`}
              onClick={() => handleTabChange('liked')}
            >
              <span className="comm-sidenav-icon"><Heart size={18} /></span>
              <span>Like</span>
            </button>
          </nav>

          {/* CTA card */}
          <div className="comm-sidebar-cta">
            <img
              src={communityCtaImg}
              alt="Share post"
              className="comm-sidebar-cta-img"
            />
            <div className="comm-sidebar-cta-body">
              <span className="comm-sidebar-badge">Community Hub</span>
              <p className="comm-sidebar-cta-text">Listed a property? Share your story with Chennai!</p>
              <button
                className="btn btn-primary btn-sm comm-sidebar-cta-btn"
                style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                onClick={handleCreatePost}
                disabled={checkingProps}
              >
                <Plus size={15} /> Create Post
              </button>
            </div>
          </div>
        </aside>

        {/* ── Main Feed ──────────────────────────────── */}
        <main className="comm-feed" ref={feedRef}>
          {activeTab === 'explore' ? (
            <CommunityExploreView
              likedIds={likedIds}
              savedIds={savedIds}
              enquireCounts={enquireCounts}
              onLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onOpenCreator={uid => setCreatorModalUserId(uid)}
              onOpenEnquiries={p => setEnquirePost(p)}
            />
          ) : (
            <>
              {/* Search users by name or @username */}
              <div style={{ position: 'relative', marginBottom: '14px' }}>
                <div className="comm-create-bar" style={{ marginBottom: 0 }}>
                  <div className="comm-create-avatar" style={{ background: 'var(--pink-100)', color: 'var(--red)' }}>
                    <Search size={18} />
                  </div>
                  <input
                    type="search"
                    value={userSearch}
                    onChange={e => setUserSearch(e.target.value)}
                    placeholder="Search users by name or @user_id…"
                    aria-label="Search community users"
                    style={{
                      flex: 1,
                      border: 'none',
                      background: 'transparent',
                      padding: '8px 6px',
                      fontSize: '0.94rem',
                      outline: 'none',
                      boxShadow: 'none',
                    }}
                  />
                  {userSearch && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => { setUserSearch(''); setUserResults([]) }}
                      aria-label="Clear user search"
                      style={{ padding: '6px 10px' }}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                {userSearch.trim() && (
                  <div
                    style={{
                      marginTop: '8px',
                      background: 'rgba(255, 255, 255, 0.96)',
                      backdropFilter: 'blur(14px)',
                      border: '1px solid var(--border)',
                      borderRadius: '16px',
                      boxShadow: 'var(--shadow-lg)',
                      overflow: 'hidden',
                    }}
                  >
                    {userSearching ? (
                      <div style={{ padding: '14px 16px', fontSize: '0.88rem', color: 'var(--muted)' }}>
                        Searching users…
                      </div>
                    ) : userResults.length === 0 ? (
                      <div style={{ padding: '14px 16px', fontSize: '0.88rem', color: 'var(--muted)' }}>
                        No users found for “{userSearch.trim()}”
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {userResults.map(u => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => setCreatorModalUserId(u.id)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              width: '100%',
                              textAlign: 'left',
                              padding: '11px 16px',
                              border: 'none',
                              borderBottom: '1px solid var(--border)',
                              background: 'transparent',
                              cursor: 'pointer',
                            }}
                          >
                            {u.avatarUrl ? (
                              <img
                                src={u.avatarUrl}
                                alt={u.name}
                                style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: '40px',
                                  height: '40px',
                                  borderRadius: '50%',
                                  background: 'var(--red)',
                                  color: '#fff',
                                  display: 'grid',
                                  placeItems: 'center',
                                  fontWeight: 700,
                                  flexShrink: 0,
                                }}
                              >
                                {(u.name || 'U').charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 700, color: 'var(--ink)', fontSize: '0.92rem' }}>
                                {u.name}
                                {u.username && (
                                  <span style={{ marginLeft: '6px', color: 'var(--red)', fontWeight: 600, fontSize: '0.82rem' }}>
                                    @{u.username}
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                                {u.city} · {u.postCount} post{u.postCount !== 1 ? 's' : ''}
                              </div>
                            </div>
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--red)' }}>
                              View Profile →
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Sort / Title bar */}
              <div className="comm-filter-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--ink)' }}>
                    {activeTab === 'home' && (filterUser ? `Community Posts by ${filterUser.name}` : 'Community Posts')}
                    {activeTab === 'my-posts' && 'My Community Posts'}
                    {activeTab === 'saved' && 'Saved Posts'}
                    {activeTab === 'liked' && 'Liked Posts'}
                  </span>
                  {activeTab === 'home' && filterUser && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => { setFilterUser(null); setPage(1) }}
                      style={{ padding: '3px 10px', fontSize: '.75rem' }}
                    >
                      Show All ×
                    </button>
                  )}
                  {activeTab !== 'home' && !loading && (
                    <span className="badge badge-featured" style={{ fontSize: '.75rem', padding: '2px 8px' }}>
                      {posts.length}
                    </span>
                  )}
                </div>
                {activeTab === 'home' && (
                  <select
                    className="comm-sort-select"
                    value={sort}
                    onChange={e => { setSort(e.target.value as 'newest' | 'oldest'); setPage(1) }}
                  >
                    <option value="newest">Latest</option>
                    <option value="oldest">Oldest</option>
                  </select>
                )}
              </div>

              {/* Post list */}
              {loading ? (
                <div className="comm-post-grid">
                  {Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className="comm-post-card skeleton-card" style={{ height: '320px' }} />
                  ))}
                </div>
              ) : posts.length === 0 ? (
                <div className="empty-state">
                  {activeTab === 'my-posts' ? (
                    <>
                      <p>You haven't posted any community stories yet.</p>
                      <button className="btn btn-primary" onClick={handleCreatePost}>Create Your First Post</button>
                    </>
                  ) : activeTab === 'saved' ? (
                    <>
                      <p>No saved community posts yet.</p>
                      <p className="muted small">Click the Save button on any post to bookmark it here.</p>
                      <button className="btn btn-primary" onClick={() => handleTabChange('home')}>Explore Community</button>
                    </>
                  ) : activeTab === 'liked' ? (
                    <>
                      <p>No liked community posts yet.</p>
                      <p className="muted small">Click the Like button on any post to see it here.</p>
                      <button className="btn btn-primary" onClick={() => handleTabChange('home')}>Explore Community</button>
                    </>
                  ) : (
                    <>
                      <p>No community posts yet. Be the first!</p>
                      <button className="btn btn-primary" onClick={handleCreatePost}>Create Post</button>
                    </>
                  )}
                </div>
              ) : (
                <div className="comm-post-grid">
                  {posts.map(p => (
                    <CommunityPostCard
                      key={p.id}
                      post={p}
                      liked={likedIds.has(p.id)}
                      saved={savedIds.has(p.id)}
                      enquireCount={enquireCounts[p.id] ?? p.enquiriesCount ?? 0}
                      showStatus={activeTab === 'my-posts'}
                      onLike={() => handleToggleLike(p.id)}
                      onToggleSave={() => handleToggleSave(p.id)}
                      onOpenCreator={uid => setCreatorModalUserId(uid)}
                      onOpenEnquiries={postItem => setEnquirePost(postItem)}
                    />
                  ))}
                </div>
              )}

              {/* Pagination */}
              {activeTab === 'home' && pages > 1 && (
                <div className="comm-pagination">
                  <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn btn-ghost btn-sm">← Prev</button>
                  <span>{page} / {pages}</span>
                  <button disabled={page >= pages} onClick={() => setPage(p => p + 1)} className="btn btn-ghost btn-sm">Next →</button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Property Listing Requirement Modal */}
      {showNoPropModal && (
        <div className="comm-modal-overlay" onClick={() => setShowNoPropModal(false)}>
          <div className="comm-modal-dialog" onClick={e => e.stopPropagation()}>
            <button className="comm-modal-close" onClick={() => setShowNoPropModal(false)} title="Close">
              <X size={16} />
            </button>
            <div className="comm-modal-icon-wrap">
              <Building2 size={30} color="var(--red)" />
            </div>
            <h3 className="comm-modal-title">Property Listing Required</h3>
            <p className="comm-modal-subtitle">
              To keep our community authentic and verified, only members who have listed at least one property on MadrasVeedu can create community posts.
            </p>
            <div className="comm-modal-benefits">
              <div className="comm-benefit-item">
                <span className="comm-benefit-check"><Check size={13} color="#fff" strokeWidth={3} /></span>
                <span><strong>100% Free</strong> property listing in Chennai</span>
              </div>
              <div className="comm-benefit-item">
                <span className="comm-benefit-check"><Check size={13} color="#fff" strokeWidth={3} /></span>
                <span>Reach genuine buyers and tenants directly</span>
              </div>
              <div className="comm-benefit-item">
                <span className="comm-benefit-check"><Check size={13} color="#fff" strokeWidth={3} /></span>
                <span>Share stories, area tips and property updates</span>
              </div>
            </div>
            <div className="comm-modal-buttons">
              <button
                className="btn btn-primary comm-modal-btn-primary"
                onClick={() => { setShowNoPropModal(false); navigate('/post-property') }}
              >
                Post Property Free →
              </button>
              <button
                className="btn btn-ghost comm-modal-btn-ghost"
                onClick={() => setShowNoPropModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Profile Modal */}
      <CommunityEditProfileModal open={editProfileOpen} onClose={() => setEditProfileOpen(false)} />

      {/* Content Creator Details Modal */}
      <CreatorProfileModal
        userId={creatorModalUserId}
        onClose={() => setCreatorModalUserId(null)}
        onViewPosts={(uid, name) => {
          setCreatorModalUserId(null)
          setUserSearch('')
          setUserResults([])
          setFilterUser({ id: uid, name })
          setActiveTab('home')
          setPage(1)
        }}
        onViewProperties={(uid, name) => {
          setCreatorModalUserId(null)
          navigate(`/properties?userId=${uid}&ownerName=${encodeURIComponent(name)}`)
        }}
      />

      {/* Post Enquiries / Comments Modal */}
      <PostEnquiriesModal
        post={enquirePost}
        onClose={() => setEnquirePost(null)}
        onCountChange={(postId, count) =>
          setEnquireCounts(prev => ({ ...prev, [postId]: count }))
        }
      />
    </div>
  )
}
