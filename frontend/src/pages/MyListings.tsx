import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PropertyImage } from '../components/PropertyCard'
import StatusBadge from '../components/StatusBadge'
import { api } from '../lib/api'
import { formatDate, formatPrice, headline, timeAgo } from '../lib/format'
import type { Enquiry, Property, PropertyStatus } from '../lib/types'

interface CommunityPost {
  id: number
  userId: number
  authorName: string
  title: string
  description: string
  imageUrl: string
  propertyId: number | null
  propertyTitle: string | null
  propertyLocality: string | null
  propertyCity: string | null
  status: PropertyStatus
  rejectionReason: string | null
  createdAt: string
  updatedAt: string
}

type Tab = 'all' | PropertyStatus | 'community' | 'enquiries'

/* ── Inline Confirm Dialog ───────────────────────────────── */
interface ConfirmState {
  title: string
  message: string
  confirmLabel: string
  danger?: boolean
  onConfirm: () => void
}

function ConfirmDialog({ title, message, confirmLabel, danger, onConfirm, onCancel }: ConfirmState & { onCancel: () => void }) {
  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 9000, padding: '16px',
      }}
      onClick={onCancel}
    >
      <div
        style={{
          background: '#fff', borderRadius: '14px', padding: '28px 24px',
          maxWidth: '420px', width: '100%', textAlign: 'center',
          boxShadow: '0 8px 32px rgba(0,0,0,.18)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <h3 style={{ marginBottom: '10px', fontSize: '1.1rem' }}>{title}</h3>
        <p style={{ color: '#6b7280', fontSize: '.93rem', marginBottom: '22px', lineHeight: 1.5 }}>{message}</p>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          <button
            className="btn btn-ghost"
            style={{ minWidth: '90px' }}
            onClick={onCancel}
          >
            No, Cancel
          </button>
          <button
            className="btn btn-primary"
            style={{ minWidth: '110px', background: danger ? '#dc2626' : undefined }}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function MyListings() {
  const [items, setItems] = useState<Property[] | null>(null)
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 })
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([])
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [tab, setTab] = useState<Tab>('all')
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)

  function load() {
    api<{ items: Property[]; counts: typeof counts }>('/my/properties')
      .then((r) => {
        setItems(r.items)
        setCounts(r.counts)
      })
      .catch((e: Error) => setError(e.message))

    api<{ items: CommunityPost[] }>('/community/posts/my')
      .then((r) => setCommunityPosts(r.items ?? []))
      .catch(() => {})

    api<{ items: Enquiry[] }>('/my/enquiries').then((r) => setEnquiries(r.items)).catch(() => {})
  }
  useEffect(load, [])

  function showFlash(msg: string) {
    setFlash(msg)
    setTimeout(() => setFlash(''), 4000)
  }

  function askConfirm(state: ConfirmState) {
    setConfirm(state)
  }

  async function remove(p: Property) {
    askConfirm({
      title: 'Delete property?',
      message: `"${p.title}" will be permanently removed. This cannot be undone.`,
      confirmLabel: 'Yes, Delete',
      danger: true,
      onConfirm: async () => {
        setConfirm(null)
        try {
          await api(`/my/properties/${p.id}`, { method: 'DELETE' })
          showFlash(`🗑 "${p.title}" has been deleted.`)
          load()
        } catch (e) {
          setError((e as Error).message)
        }
      },
    })
  }

  async function removeCommunity(c: CommunityPost) {
    askConfirm({
      title: 'Delete community post?',
      message: `"${c.title}" will be permanently removed. This cannot be undone.`,
      confirmLabel: 'Yes, Delete',
      danger: true,
      onConfirm: async () => {
        setConfirm(null)
        try {
          await api(`/community/posts/${c.id}`, { method: 'DELETE' })
          showFlash(`🗑 Community post "${c.title}" has been deleted.`)
          load()
        } catch (e) {
          setError((e as Error).message)
        }
      },
    })
  }

  const commCounts = {
    pending: communityPosts.filter((c) => c.status === 'pending').length,
    approved: communityPosts.filter((c) => c.status === 'approved').length,
    rejected: communityPosts.filter((c) => c.status === 'rejected').length,
  }

  const shownProperties = items?.filter((p) => tab === 'all' || p.status === tab) ?? []
  const shownCommunity = communityPosts.filter((c) => tab === 'all' || tab === 'community' || c.status === tab)

  const totalAll = (items?.length ?? 0) + communityPosts.length
  const totalPending = counts.pending + commCounts.pending
  const totalLive = counts.approved + commCounts.approved
  const totalRejected = counts.rejected + commCounts.rejected

  const TABS: [Tab, string, number][] = [
    ['all', 'All', totalAll],
    ['pending', 'Pending', totalPending],
    ['approved', 'Live', totalLive],
    ['rejected', 'Rejected', totalRejected],
    ['community', 'Community Posts', communityPosts.length],
    ['enquiries', 'Enquiries', enquiries.length],
  ]

  const hasAnyItems = (tab !== 'community' && shownProperties.length > 0) || (tab !== 'enquiries' && shownCommunity.length > 0)

  return (
    <div className="container page-pad">
      <div className="section-head">
        <div>
          <span className="eyebrow">Your properties</span>
          <h1>My Listings</h1>
          <p className="muted">Track the approval status of properties and community posts you posted.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link to="/post-property" className="btn btn-primary">+ Post Property</Link>
          <Link to="/community/create" className="btn btn-ghost" style={{ border: '1.5px solid var(--border)' }}>+ Create Community Post</Link>
        </div>
      </div>

      <div className="tabs">
        {TABS.map(([k, l, n]) => (
          <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
            {l} <span className="count-pill">{n}</span>
          </button>
        ))}
      </div>

      {flash && <div className="alert alert-success" style={{ marginTop: '12px' }} onClick={() => setFlash('')}>{flash}</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {!items && !error && <div className="page-loading">Loading…</div>}

      {tab === 'enquiries' ? (
        enquiries.length === 0 ? (
          <div className="empty-state"><p>No enquiries yet. They'll appear here when buyers contact you.</p></div>
        ) : (
          <div className="enquiry-list">
            {enquiries.map((e) => (
              <div className="panel enquiry" key={e.id}>
                <div className="enquiry-head">
                  <strong>{e.name}</strong>
                  <small className="muted">{timeAgo(e.createdAt)}</small>
                </div>
                <p className="small">
                  📞 <a href={`tel:${e.phone}`}>{e.phone}</a>
                  {e.email && <> · ✉️ <a href={`mailto:${e.email}`}>{e.email}</a></>}
                </p>
                {e.message && <p>{e.message}</p>}
                {e.propertyId ? (
                  <Link to={`/property/${e.propertyId}`} className="small">Re: {e.propertyTitle}</Link>
                ) : (
                  <span className="small muted">Re: {e.propertyTitle || 'Community Profile Callback'}</span>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        items && (
          !hasAnyItems ? (
            <div className="empty-state">
              <p>
                {tab === 'all'
                  ? "You haven't posted any properties or community posts yet."
                  : tab === 'community'
                  ? "You haven't created any community posts yet."
                  : `No ${tab} submissions.`}
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '12px' }}>
                <Link to="/post-property" className="btn btn-primary">Post a Property</Link>
                <Link to="/community/create" className="btn btn-ghost" style={{ border: '1.5px solid var(--border)' }}>Create Community Post</Link>
              </div>
            </div>
          ) : (
            <div className="my-list">
              {/* Properties */}
              {tab !== 'community' && shownProperties.map((p) => (
                <div className="panel my-item" key={`prop-${p.id}`}>
                  <Link to={`/property/${p.id}`} className="my-thumb">
                    <PropertyImage src={p.images[0]} alt={p.title} />
                  </Link>
                  <div className="my-info">
                    <div className="my-top">
                      <StatusBadge status={p.status} />
                      <span className="type-pill" style={{ background: 'var(--pink-100)', color: 'var(--ink-2)', fontSize: '.75rem', fontWeight: 600, padding: '2px 8px', borderRadius: '12px' }}>
                        Property
                      </span>
                      <span className="muted small">#{p.id} · Posted {formatDate(p.createdAt)} via {p.source === 'app' ? 'App' : 'Website'}</span>
                    </div>
                    <Link to={`/property/${p.id}`}><h3>{p.title}</h3></Link>
                    <p className="muted small">{headline(p)} · {p.locality} · {formatPrice(p.price, p.listingType)}</p>
                    {p.status === 'pending' && <p className="note note-info">⏳ Waiting for admin approval. It will go live automatically once approved.</p>}
                    {p.status === 'rejected' && <p className="note note-error">✖ Not approved: {p.rejectionReason}</p>}
                    {p.status === 'approved' && <p className="note note-success">✔ Live since {formatDate(p.reviewedAt)} · {p.views} views</p>}
                  </div>
                  <div className="my-actions">
                    <Link to={`/edit-property/${p.id}`} className="btn btn-ghost btn-sm">Edit</Link>
                    <button className="btn btn-ghost btn-sm danger" onClick={() => remove(p)}>Delete</button>
                  </div>
                </div>
              ))}

              {/* Community Posts */}
              {shownCommunity.map((c) => (
                <div className="panel my-item" key={`comm-${c.id}`} style={{ borderLeft: '4px solid var(--red)' }}>
                  <div className="my-thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5eaec', borderRadius: '8px', overflow: 'hidden' }}>
                    {c.imageUrl ? (
                      <img src={c.imageUrl} alt={c.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontSize: '2.4rem' }}>🤝</span>
                    )}
                  </div>
                  <div className="my-info">
                    <div className="my-top" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <StatusBadge status={c.status} />
                      <span className="type-pill" style={{ background: 'var(--pink-100)', color: 'var(--red)', fontSize: '.75rem', fontWeight: 600, padding: '2px 8px', borderRadius: '12px' }}>
                        Community Post
                      </span>
                      <span className="muted small">Submitted {formatDate(c.createdAt)}</span>
                    </div>
                    <h3>{c.title}</h3>
                    <p className="muted small" style={{ margin: '4px 0 8px' }}>
                      {c.description.length > 180 ? c.description.slice(0, 180) + '…' : c.description}
                    </p>
                    {c.propertyTitle && (
                      <p className="small" style={{ color: 'var(--red-dark)', fontWeight: 600, margin: '2px 0 6px' }}>
                        🏠 Linked Property: <Link to={`/property/${c.propertyId}`} style={{ color: 'var(--red)' }}>{c.propertyTitle}</Link> {c.propertyLocality && `· ${c.propertyLocality}, ${c.propertyCity}`}
                      </p>
                    )}
                    {c.status === 'pending' && (
                      <p className="note note-info">⏳ Waiting for admin approval. Your community post is under review and will appear on the Community page once approved.</p>
                    )}
                    {c.status === 'rejected' && (
                      <p className="note note-error">✖ Not approved: {c.rejectionReason || 'Does not meet community guidelines'}</p>
                    )}
                    {c.status === 'approved' && (
                      <p className="note note-success">✔ Approved! Your post is live on the Community page. <Link to="/community" style={{ textDecoration: 'underline', marginLeft: '6px', fontWeight: 600 }}>View in Community →</Link></p>
                    )}
                  </div>
                  <div className="my-actions">
                    {c.status === 'approved' && (
                      <Link to="/community" className="btn btn-ghost btn-sm">View</Link>
                    )}
                    <button className="btn btn-ghost btn-sm danger" onClick={() => removeCommunity(c)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )
        )
      )}

      {/* Confirm Dialog */}
      {confirm && (
        <ConfirmDialog
          {...confirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
