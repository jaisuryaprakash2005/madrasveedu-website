import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import communityCtaImg from '../assets/community-cta.jpg'
import logo from '../assets/logo.png'
import { ApiError, api, imageUrl } from '../lib/api'
import { useAuth } from '../lib/auth'
import NotificationBell from '../components/NotificationBell'
import '../styles/community-ig.css'
import {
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
  Send,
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
  likesCount?: number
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
/** SQLite stores UTC "YYYY-MM-DD HH:MM:SS" with no zone; parse it as UTC (it was read as local time,
 *  so a comment posted just now showed as "5h ago" in India). */
function parseDbDate(value: string): Date {
  const iso = value.includes('T') ? value : value.replace(' ', 'T')
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + 'Z')
}

function timeAgo(value: string): string {
  const diff = Math.max(0, (Date.now() - parseDbDate(value).getTime()) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d`
  return `${Math.floor(diff / (86400 * 7))}w`
}

function memberSince(value: string): string {
  const d = parseDbDate(value)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

const plural = (n: number, word: string) => `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`

/** Open dialogs, newest last: Escape closes only the top one (e.g. a profile opened over comments). */
const dialogStack: Array<{ current: () => void }> = []

/** Escape closes the dialog and the page behind it stops scrolling while it is open. */
function useDialog(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })
  useEffect(() => {
    if (!open) return
    const entry = closeRef
    dialogStack.push(entry)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dialogStack[dialogStack.length - 1] === entry) entry.current()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      dialogStack.splice(dialogStack.indexOf(entry), 1)
      // Unlock only when the last dialog closes (two can close in the same render).
      if (dialogStack.length === 0) document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open])
}

function Avatar({ src, name, size = 'md', ring = false }: { src?: string; name?: string; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; ring?: boolean }) {
  const inner = src ? (
    <img src={imageUrl(src)} alt="" className="ig-avatar-img" loading="lazy" />
  ) : (
    <span className="ig-avatar-initial">{name?.trim()?.[0]?.toUpperCase() || <UserIcon size={14} />}</span>
  )
  return (
    <span className={`ig-avatar ig-avatar-${size}${ring ? ' ig-avatar-ring' : ''}`} aria-hidden="true">
      {ring ? <span className="ig-avatar-ring-inner">{inner}</span> : inner}
    </span>
  )
}

async function sharePost(post: CommunityPost): Promise<boolean> {
  const url = `${window.location.origin}/community#post-${post.id}`
  if (navigator.share) {
    try {
      await navigator.share({ title: post.title, text: post.description.slice(0, 100), url })
      return false
    } catch {
      // cancelled or unsupported → fall back to clipboard
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return true
  } catch {
    return false
  }
}

/* ── Community Post Card (Instagram-style feed post) ────── */
interface PostCardProps {
  post: CommunityPost
  liked: boolean
  saved: boolean
  likesCount: number
  enquireCount: number
  showStatus?: boolean
  onLike: () => void
  onToggleSave: () => void
  onOpenCreator: (userId: number) => void
  onOpenEnquiries: (post: CommunityPost) => void
  onCommentAdded: () => void
}

function CommunityPostCard({
  post,
  liked,
  saved,
  likesCount,
  enquireCount,
  showStatus,
  onLike,
  onToggleSave,
  onOpenCreator,
  onOpenEnquiries,
  onCommentAdded,
}: PostCardProps) {
  const { user, openLoginModal } = useAuth()
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const [burst, setBurst] = useState(0)
  const [comment, setComment] = useState('')
  const [posting, setPosting] = useState(false)
  const [commentNote, setCommentNote] = useState('')
  const short = post.description.length > 125
  const handle = post.authorUsername || post.authorName
  const place = [post.propertyLocality, post.propertyCity].filter(Boolean).join(', ') || post.authorCity || ''

  const handleShare = async () => {
    if (await sharePost(post)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleLikeClick = () => {
    if (!user) { openLoginModal(); return }
    onLike()
  }

  // Double-tap the photo to like (never un-likes, like Instagram)
  const handleDoubleTap = () => {
    if (!user) { openLoginModal(); return }
    setBurst(b => b + 1)
    if (!liked) onLike()
  }

  const handleSaveClick = () => {
    if (!user) { openLoginModal(); return }
    onToggleSave()
  }

  const handleComment = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) { openLoginModal(); return }
    const text = comment.trim()
    if (!text) return
    setPosting(true)
    setCommentNote('')
    try {
      await api(`/community/posts/${post.id}/enquiries`, { method: 'POST', body: { message: text } })
      setComment('')
      setCommentNote('Comment posted')
      onCommentAdded()
      setTimeout(() => setCommentNote(''), 2500)
    } catch (err) {
      setCommentNote(err instanceof ApiError ? err.message : 'Could not post comment')
    } finally {
      setPosting(false)
    }
  }

  return (
    <article className="ig-post" id={`post-${post.id}`}>
      {/* Header */}
      <header className="ig-post-head">
        <button
          type="button"
          className="ig-post-author"
          onClick={() => onOpenCreator(post.userId)}
          title={`View ${post.authorName}'s profile`}
        >
          <Avatar src={post.authorAvatar} name={post.authorName} size="sm" ring />
          <span className="ig-post-author-text">
            <span className="ig-post-user">
              {handle}
              <span className="ig-post-dot" aria-hidden="true">•</span>
              <time className="ig-post-time" dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
            </span>
            {place && <span className="ig-post-place">{place}</span>}
          </span>
        </button>
        {showStatus && post.status && (
          <span className={`comm-status-badge comm-status-${post.status}`}>
            {post.status === 'approved' && '✅ Live'}
            {post.status === 'pending' && '⏳ In Review'}
            {post.status === 'rejected' && '❌ Rejected'}
          </span>
        )}
      </header>

      {/* Photo */}
      {post.imageUrl && (
        <div className="ig-post-media" onDoubleClick={handleDoubleTap}>
          <img src={imageUrl(post.imageUrl)} alt={post.title} className="ig-post-img" loading="lazy" />
          {burst > 0 && (
            <span key={burst} className="ig-heart-burst" aria-hidden="true">
              <Heart size={96} fill="currentColor" />
            </span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="ig-actions">
        <button
          type="button"
          className={`ig-icon-btn ig-like ${liked ? 'is-on' : ''}`}
          onClick={handleLikeClick}
          aria-pressed={liked}
          aria-label={liked ? 'Unlike' : 'Like'}
          title={liked ? 'Unlike' : 'Like'}
        >
          <Heart size={24} fill={liked ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className="ig-icon-btn"
          onClick={() => onOpenEnquiries(post)}
          aria-label="Comments"
          title="Enquire / Comments"
        >
          <MessageCircle size={24} />
        </button>
        <button type="button" className="ig-icon-btn" onClick={handleShare} aria-label="Share post" title="Share post">
          {copied ? <Check size={22} /> : <Send size={22} />}
        </button>
        {copied && <span className="ig-copied">Link copied</span>}
        <button
          type="button"
          className={`ig-icon-btn ig-save ${saved ? 'is-on' : ''}`}
          onClick={handleSaveClick}
          aria-pressed={saved}
          aria-label={saved ? 'Remove from saved' : 'Save post'}
          title={saved ? 'Unsave post' : 'Save post'}
        >
          <Bookmark size={24} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="ig-post-body">
        <p className="ig-likes">{likesCount > 0 ? plural(likesCount, 'like') : 'Be the first to like this'}</p>

        {/* Caption */}
        <div className="ig-caption">
          <button type="button" className="ig-caption-user" onClick={() => onOpenCreator(post.userId)}>
            {handle}
          </button>{' '}
          <span className="ig-caption-title">{post.title}</span>
          {post.description && (
            <p className="ig-caption-desc">
              {!short || expanded ? post.description : post.description.slice(0, 125).trimEnd() + '… '}
              {short && !expanded && (
                <button type="button" className="ig-more" onClick={() => setExpanded(true)}>more</button>
              )}
            </p>
          )}
        </div>

        {/* Linked property */}
        {post.propertyId && post.propertyTitle && (
          <Link to={`/property/${post.propertyId}`} className="ig-property-chip">
            <Building2 size={14} />
            <span className="ig-property-chip-text">
              <strong>{post.propertyTitle}</strong>
              {post.propertyLocality && <span>{post.propertyLocality}{post.propertyCity ? `, ${post.propertyCity}` : ''}</span>}
            </span>
            <span className="ig-property-chip-go" aria-hidden="true">View →</span>
          </Link>
        )}

        <button type="button" className="ig-view-comments" onClick={() => onOpenEnquiries(post)}>
          {enquireCount > 0
            ? enquireCount === 1 ? 'View 1 comment' : `View all ${enquireCount} comments`
            : 'Enquire or add the first comment'}
        </button>

        {/* Inline composer */}
        <form className="ig-inline-composer" onSubmit={handleComment}>
          <input
            type="text"
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder={user ? 'Add a comment…' : 'Sign in to comment…'}
            onFocus={() => { if (!user) openLoginModal() }}
            maxLength={1000}
            aria-label={`Comment on ${post.title}`}
          />
          {comment.trim() && (
            <button type="submit" className="ig-post-link" disabled={posting}>
              {posting ? 'Posting…' : 'Post'}
            </button>
          )}
        </form>
        {commentNote && <p className="ig-inline-note" role="status">{commentNote}</p>}
      </div>
    </article>
  )
}

/* ── Explore tile (Instagram explore grid) ─────────────── */
function CommunityPostTile({
  post,
  likesCount,
  enquireCount,
  onOpen,
}: {
  post: CommunityPost
  likesCount: number
  enquireCount: number
  onOpen: (post: CommunityPost) => void
}) {
  return (
    <button type="button" className="ig-tile" onClick={() => onOpen(post)} id={`post-${post.id}`} title={post.title}>
      {post.imageUrl ? (
        <img src={imageUrl(post.imageUrl)} alt={post.title} loading="lazy" />
      ) : (
        <span className="ig-tile-text">{post.title}</span>
      )}
      <span className="ig-tile-caption">
        <strong>{post.propertyTitle || post.title}</strong>
        {post.propertyLocality && <span>{post.propertyLocality}</span>}
      </span>
      <span className="ig-tile-overlay" aria-hidden="true">
        <span><Heart size={20} fill="currentColor" /> {likesCount}</span>
        <span><MessageCircle size={20} fill="currentColor" /> {enquireCount}</span>
      </span>
    </button>
  )
}

/* ── Community Explore View (Community Posts Based on Linked Property) ── */
function CommunityExploreView({
  likesFor,
  commentsFor,
  onOpenEnquiries,
}: {
  likesFor: (post: CommunityPost) => number
  commentsFor: (post: CommunityPost) => number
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
        <div className="ig-explore-grid">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="ig-tile skeleton-card" />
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
        <div className="ig-explore-grid">
          {posts.map(p => (
            <CommunityPostTile
              key={p.id}
              post={p}
              likesCount={likesFor(p)}
              enquireCount={commentsFor(p)}
              onOpen={onOpenEnquiries}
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
  const wasOpen = useRef(false)

  useDialog(open && !!user, onClose)

  // Fill the form only when the dialog opens. Re-running on every `user` change wiped unsaved
  // name/bio edits as soon as a new profile photo finished uploading (the upload refreshes `user`).
  useEffect(() => {
    const justOpened = open && !wasOpen.current
    wasOpen.current = open
    if (justOpened && user) {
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
              <img src={imageUrl(avatarUrl)} alt={name} className="comm-setup-avatar-img" />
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

/* ── 4. Content Creator Details Popup Modal (Instagram-style profile) ── */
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
  const { user, openLoginModal } = useAuth()
  const [creator, setCreator] = useState<CreatorDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [phoneInput, setPhoneInput] = useState('')
  const [cbBusy, setCbBusy] = useState(false)
  const [cbSent, setCbSent] = useState(false)
  const [cbError, setCbError] = useState('')

  useDialog(!!userId, onClose)

  useEffect(() => {
    if (!userId) return
    setLoading(true)
    setError('')
    setCreator(null)
    setCbSent(false)
    setCbError('')
    api<{ creator: CreatorDetails }>(`/community/creators/${userId}`)
      .then(res => setCreator(res.creator))
      .catch(() => setError('Could not load creator details.'))
      .finally(() => setLoading(false))
  }, [userId])

  // Prefill the phone separately so logging in while the popup is open doesn't reload the profile.
  useEffect(() => {
    if (userId) setPhoneInput(user?.phone || '')
  }, [userId, user?.phone])

  if (!userId) return null

  const isSelf = !!user && creator?.id === user.id

  const handleCallback = async () => {
    if (!creator) return
    if (!user) { openLoginModal(); return }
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
      <div
        className="comm-modal-dialog comm-creator-modal ig-profile"
        role="dialog"
        aria-modal="true"
        aria-label={creator ? `${creator.name}'s profile` : 'Creator profile'}
        onClick={e => e.stopPropagation()}
      >
        <button type="button" className="comm-modal-close" onClick={onClose} title="Close" aria-label="Close">
          <X size={16} />
        </button>

        {loading ? (
          <div className="ig-profile-skeleton" aria-label="Loading creator profile">
            <span className="ig-sk-circle" />
            <span className="ig-sk-lines"><span /><span /><span /></span>
          </div>
        ) : error || !creator ? (
          <div style={{ padding: '24px 0', textAlign: 'center' }}>
            <p className="muted">{error || 'Creator not found.'}</p>
          </div>
        ) : (
          <>
            <div className="ig-profile-head">
              <Avatar src={creator.avatarUrl} name={creator.name} size="xl" ring />
              <div className="ig-profile-main">
                <h3 className="ig-profile-handle">{creator.username || creator.name}</h3>
                <div className="ig-profile-stats">
                  <button
                    type="button"
                    onClick={() => onViewPosts(creator.id, creator.name)}
                    title={`View community posts by ${creator.name}`}
                  >
                    <strong>{creator.postsCount}</strong> {creator.postsCount === 1 ? 'post' : 'posts'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewProperties(creator.id, creator.name)}
                    title={`View properties listed by ${creator.name}`}
                  >
                    <strong>{creator.propertiesCount}</strong> {creator.propertiesCount === 1 ? 'property' : 'properties'}
                  </button>
                  <span>
                    <strong>{memberSince(creator.createdAt)}</strong> member since
                  </span>
                </div>
              </div>
            </div>

            <div className="ig-profile-bio">
              <strong className="ig-profile-name">{creator.name}</strong>
              <p>{creator.bio ? creator.bio : <span className="muted">No bio added yet.</span>}</p>
              <div className="ig-profile-meta">
                {creator.city && <span><MapPin size={13} /> {creator.city}</span>}
                {creator.email && (
                  <a href={`mailto:${creator.email}`}><Mail size={13} /> {creator.email}</a>
                )}
              </div>
            </div>

            <div className="ig-profile-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onViewPosts(creator.id, creator.name)}
              >
                <FileText size={15} /> View posts
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onViewProperties(creator.id, creator.name)}
              >
                <Building2 size={15} /> Properties
              </button>
            </div>

            {!isSelf && (
              <div className="comm-callback-box">
                {cbSent ? (
                  <div className="alert alert-success" style={{ margin: 0 }}>
                    ✓ Callback request sent! Your details are now in {creator.name.split(' ')[0]}&apos;s Enquiries section.
                  </div>
                ) : (
                  <>
                    {user && !user.phone && (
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
                      <span>{cbBusy ? 'Sending Request…' : user ? 'Callback' : 'Sign in to request a callback'}</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

/* ── 5. Post Enquiries / Comments Modal (Instagram split view) ── */
function PostEnquiriesModal({
  post,
  liked,
  saved,
  likesCount,
  onLike,
  onToggleSave,
  onOpenCreator,
  onClose,
  onCountChange,
}: {
  post: CommunityPost | null
  liked: boolean
  saved: boolean
  likesCount: number
  onLike: () => void
  onToggleSave: () => void
  onOpenCreator: (userId: number) => void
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
  const [copied, setCopied] = useState(false)
  const composerRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useDialog(!!post, onClose)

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
    if (item.parentId) (acc[item.parentId] ??= []).push(item)
    return acc
  }, {})
  // Replies read top-to-bottom in the order they were written (the API returns newest first).
  for (const list of Object.values(repliesByParent)) list.sort((a, b) => a.id - b.id)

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
        listRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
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

  const handleDeleteOne = async (item: CommunityPostEnquiry) => {
    const replyCount = repliesByParent[item.id]?.length ?? 0
    const what = item.parentId
      ? 'this reply'
      : replyCount ? `this comment and its ${replyCount === 1 ? 'reply' : `${replyCount} replies`}` : 'this comment'
    if (!window.confirm(`Delete ${what}? This can't be undone.`)) return
    try {
      await api(`/community/posts/${post.id}/enquiries/${item.id}`, { method: 'DELETE' })
      const next = items.filter(i => i.id !== item.id && i.parentId !== item.id)
      setItems(next)
      onCountChange(post.id, next.filter(i => !i.parentId).length)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete comment')
    }
  }

  const handleDeleteAll = async () => {
    if (!isCreator) return
    if (!window.confirm(`Delete all ${plural(topComments.length, 'comment')} and replies on this post? This can't be undone.`)) return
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

  const handleShare = async () => {
    if (await sharePost(post)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const requireUser = (fn: () => void) => () => { if (!user) openLoginModal(); else fn() }
  const handle = post.authorUsername || post.authorName
  const headingTarget = post.propertyTitle || post.title

  return (
    <div className="comm-modal-overlay ig-comments-overlay" onClick={onClose}>
      <button type="button" className="ig-overlay-close" onClick={onClose} aria-label="Close">
        <X size={26} />
      </button>
      <div
        className={`comm-ig-modal ig-comments ${post.imageUrl ? 'has-media' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={`Comments for ${headingTarget}`}
        onClick={e => e.stopPropagation()}
      >
        {post.imageUrl && (
          <div className="ig-comments-media">
            <img src={imageUrl(post.imageUrl)} alt={post.title} />
          </div>
        )}

        <div className="ig-comments-panel">
          {/* Header: author + property */}
          <div className="ig-comments-head">
            <button type="button" className="ig-post-author" onClick={() => onOpenCreator(post.userId)}>
              <Avatar src={post.authorAvatar} name={post.authorName} size="sm" ring />
              <span className="ig-post-author-text">
                <span className="ig-post-user">{handle}</span>
                {post.propertyId && post.propertyTitle ? (
                  <span className="ig-post-place">{headingTarget}</span>
                ) : (
                  post.authorCity && <span className="ig-post-place">{post.authorCity}</span>
                )}
              </span>
            </button>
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
              <button type="button" className="comm-ig-close-btn" onClick={onClose} title="Close" aria-label="Close">
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="comm-ig-list" ref={listRef}>
            {/* Caption as the first entry, like Instagram */}
            <div className="comm-ig-row ig-caption-row">
              <Avatar src={post.authorAvatar} name={post.authorName} size="sm" />
              <div className="comm-ig-content">
                <p className="comm-ig-text">
                  <strong className="comm-ig-user">{handle}</strong>{' '}
                  <strong className="ig-caption-title">{post.title}</strong>
                </p>
                {post.description && <p className="comm-ig-text ig-caption-full">{post.description}</p>}
                {post.propertyId && post.propertyTitle && (
                  <Link to={`/property/${post.propertyId}`} className="ig-property-chip ig-property-chip-sm" onClick={onClose}>
                    <Building2 size={13} />
                    <span className="ig-property-chip-text">
                      <strong>{post.propertyTitle}</strong>
                      {post.propertyLocality && <span>{post.propertyLocality}{post.propertyCity ? `, ${post.propertyCity}` : ''}</span>}
                    </span>
                    <span className="ig-property-chip-go" aria-hidden="true">View →</span>
                  </Link>
                )}
                <div className="comm-ig-submeta"><span>{timeAgo(post.createdAt)}</span></div>
              </div>
            </div>

            {error && <div className="alert alert-error" style={{ margin: '8px 0' }}>{error}</div>}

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
                      <button type="button" className="ig-avatar-btn" onClick={() => onOpenCreator(c.userId)} aria-label={`View ${c.authorName}'s profile`}>
                        <Avatar src={c.authorAvatar} name={c.authorName} size="sm" />
                      </button>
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
                              onClick={() => handleDeleteOne(c)}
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
                                <Avatar src={r.authorAvatar} name={r.authorName} size="xs" />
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
                                        onClick={() => handleDeleteOne(r)}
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

          {/* Action bar */}
          <div className="ig-comments-actions">
            <div className="ig-actions">
              <button
                type="button"
                className={`ig-icon-btn ig-like ${liked ? 'is-on' : ''}`}
                onClick={requireUser(onLike)}
                aria-pressed={liked}
                aria-label={liked ? 'Unlike' : 'Like'}
              >
                <Heart size={24} fill={liked ? 'currentColor' : 'none'} />
              </button>
              <button type="button" className="ig-icon-btn" onClick={() => composerRef.current?.focus()} aria-label="Write a comment">
                <MessageCircle size={24} />
              </button>
              <button type="button" className="ig-icon-btn" onClick={handleShare} aria-label="Share post">
                {copied ? <Check size={22} /> : <Send size={22} />}
              </button>
              {copied && <span className="ig-copied">Link copied</span>}
              <button
                type="button"
                className={`ig-icon-btn ig-save ${saved ? 'is-on' : ''}`}
                onClick={requireUser(onToggleSave)}
                aria-pressed={saved}
                aria-label={saved ? 'Remove from saved' : 'Save post'}
              >
                <Bookmark size={24} fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>
            <p className="ig-likes">{likesCount > 0 ? plural(likesCount, 'like') : 'Be the first to like this'}</p>
            <p className="ig-comments-date">{parseDbDate(post.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>

          {/* Composer */}
          <form className="comm-ig-composer" onSubmit={handleSubmit}>
            <Avatar src={user?.avatarUrl} name={user?.name} size="xs" />
            <input
              ref={composerRef}
              type="text"
              className="comm-ig-input"
              placeholder={user ? 'Add a comment…' : 'Sign in to comment…'}
              value={message}
              onChange={e => setMessage(e.target.value)}
              onFocus={() => { if (!user) openLoginModal() }}
              maxLength={1000}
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
    </div>
  )
}

/* ── Main Page ──────────────────────────────────────────── */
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
  const [likeCounts, setLikeCounts] = useState<Record<number, number>>({})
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
    setActiveTab(tab)
    setPage(1)
    feedRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const likesFor = (p: CommunityPost) => likeCounts[p.id] ?? p.likesCount ?? 0
  const commentsFor = (p: CommunityPost) => enquireCounts[p.id] ?? p.enquiriesCount ?? 0
  const bumpComments = (p: CommunityPost) =>
    setEnquireCounts(prev => ({ ...prev, [p.id]: (prev[p.id] ?? p.enquiriesCount ?? 0) + 1 }))

  async function handleToggleLike(post: CommunityPost) {
    const postId = post.id
    const isCurrentlyLiked = likedIds.has(postId)
    const before = likesFor(post)
    setLikeCounts(prev => ({ ...prev, [postId]: Math.max(0, before + (isCurrentlyLiked ? -1 : 1)) }))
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
      setLikeCounts(prev => ({ ...prev, [postId]: before }))
      setLikedIds(prev => {
        const next = new Set(prev)
        if (isCurrentlyLiked) next.add(postId)
        else next.delete(postId)
        return next
      })
    }
  }

  async function handleToggleSave(postId: number) {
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

  // Real authors from the posts on screen — used for the stories row and the right-hand rail.
  const feedAuthors: Array<{ id: number; name: string; username: string; avatar: string; city: string }> = []
  if (activeTab !== 'explore') {
    const seen = new Set<number>()
    for (const p of posts) {
      if (seen.has(p.userId)) continue
      seen.add(p.userId)
      feedAuthors.push({ id: p.userId, name: p.authorName, username: p.authorUsername || '', avatar: p.authorAvatar || '', city: p.authorCity || '' })
    }
  }
  const showStories = activeTab === 'home' && !filterUser && !loading && feedAuthors.length > 0
  const suggested = feedAuthors.filter(a => a.id !== user?.id).slice(0, 5)

  if (authLoading) {
    return <div className="page-loading">Loading Community…</div>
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
                  <img src={imageUrl(user.avatarUrl)} alt={user.name} className="comm-profile-corner-avatar" />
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
              likesFor={likesFor}
              commentsFor={commentsFor}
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
                                src={imageUrl(u.avatarUrl)}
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

              {/* Stories row — creators in this feed */}
              {showStories && (
                <div className="ig-stories" role="list" aria-label="Creators in this feed">
                  {feedAuthors.map(a => (
                    <button
                      key={a.id}
                      type="button"
                      role="listitem"
                      className="ig-story"
                      onClick={() => setCreatorModalUserId(a.id)}
                      title={`View ${a.name}'s profile`}
                    >
                      <Avatar src={a.avatar} name={a.name} size="lg" ring />
                      <span className="ig-story-name">{a.username || a.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              )}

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
                <div className="ig-feed">
                  {Array.from({ length: 3 }, (_, i) => (
                    <div key={i} className="ig-post ig-post-skeleton skeleton-card" />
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
                <div className="ig-feed">
                  {posts.map(p => (
                    <CommunityPostCard
                      key={p.id}
                      post={p}
                      liked={likedIds.has(p.id)}
                      saved={savedIds.has(p.id)}
                      likesCount={likesFor(p)}
                      enquireCount={commentsFor(p)}
                      showStatus={activeTab === 'my-posts'}
                      onLike={() => handleToggleLike(p)}
                      onToggleSave={() => handleToggleSave(p.id)}
                      onOpenCreator={uid => setCreatorModalUserId(uid)}
                      onOpenEnquiries={postItem => setEnquirePost(postItem)}
                      onCommentAdded={() => bumpComments(p)}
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

        {/* ── Right rail (wide screens) ─────────────── */}
        <aside className="comm-sidebar-right" aria-label="Your account and suggested creators">
          {user ? (
            <div className="ig-rail-me">
              <Avatar src={user.avatarUrl} name={user.name} size="md" />
              <span className="ig-rail-text">
                <strong>{user.username || user.name}</strong>
                <span>{user.name}</span>
              </span>
              <button type="button" className="ig-rail-link" onClick={() => setEditProfileOpen(true)}>Edit</button>
            </div>
          ) : (
            <div className="ig-rail-signin">
              <p>Sign in to like, save and comment on property stories.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={openLoginModal}>Sign in</button>
            </div>
          )}

          {suggested.length > 0 && (
            <div className="ig-rail-section">
              <div className="ig-rail-title">Creators in this feed</div>
              {suggested.map(a => (
                <div key={a.id} className="ig-rail-row">
                  <button type="button" className="ig-rail-person" onClick={() => setCreatorModalUserId(a.id)}>
                    <Avatar src={a.avatar} name={a.name} size="sm" />
                    <span className="ig-rail-text">
                      <strong>{a.username || a.name}</strong>
                      <span>{a.city ? `${a.name} · ${a.city}` : a.name}</span>
                    </span>
                  </button>
                  <button type="button" className="ig-rail-link" onClick={() => setCreatorModalUserId(a.id)}>View</button>
                </div>
              ))}
            </div>
          )}

          <p className="ig-rail-foot">MadrasVeedu Community · Verified owners sharing real property stories</p>
        </aside>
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

      {/* Post Enquiries / Comments Modal */}
      <PostEnquiriesModal
        post={enquirePost}
        liked={!!enquirePost && likedIds.has(enquirePost.id)}
        saved={!!enquirePost && savedIds.has(enquirePost.id)}
        likesCount={enquirePost ? likesFor(enquirePost) : 0}
        onLike={() => { if (enquirePost) handleToggleLike(enquirePost) }}
        onToggleSave={() => { if (enquirePost) handleToggleSave(enquirePost.id) }}
        onOpenCreator={uid => setCreatorModalUserId(uid)}
        onClose={() => setEnquirePost(null)}
        onCountChange={(postId, count) =>
          setEnquireCounts(prev => ({ ...prev, [postId]: count }))
        }
      />

      {/* Content Creator Details Modal — rendered after the comments modal so it opens on top of it */}
      <CreatorProfileModal
        userId={creatorModalUserId}
        onClose={() => setCreatorModalUserId(null)}
        onViewPosts={(uid, name) => {
          setCreatorModalUserId(null)
          setEnquirePost(null)
          setUserSearch('')
          setUserResults([])
          setFilterUser({ id: uid, name })
          setActiveTab('home')
          setPage(1)
          feedRef.current?.scrollIntoView({ behavior: 'smooth' })
        }}
        onViewProperties={(uid, name) => {
          setCreatorModalUserId(null)
          navigate(`/properties?userId=${uid}&ownerName=${encodeURIComponent(name)}`)
        }}
      />
    </div>
  )
}
