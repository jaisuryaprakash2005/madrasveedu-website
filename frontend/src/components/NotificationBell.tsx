import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { ArrowLeft, Bell, Building2, Check, Heart, MessageCircle, PhoneCall } from './DetailIcons'

interface NotificationItem {
  id: number
  actorUserId?: number | null
  actorName?: string
  actorUsername?: string
  actorAvatar?: string
  type: string
  title: string
  message: string
  imageUrl?: string
  link: string
  isRead: boolean
  createdAt: string
}

function shortTimeAgo(iso: string): string {
  const diff = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return 'now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`
  return `${Math.floor(diff / 604800)}w`
}

function getBucket(iso: string): string {
  const diffDays = (Date.now() - new Date(iso).getTime()) / 86400000
  if (diffDays < 1) return 'Today'
  if (diffDays < 2) return 'Yesterday'
  if (diffDays < 7) return 'Last 7 days'
  if (diffDays < 30) return 'Last 30 days'
  return 'Earlier'
}

function TypeBadge({ type }: { type: string }) {
  if (type === 'like') {
    return (
      <span className="notif-avatar-badge like">
        <Heart size={10} fill="#fff" color="#fff" />
      </span>
    )
  }
  if (type === 'comment' || type === 'reply') {
    return (
      <span className="notif-avatar-badge comment">
        <MessageCircle size={10} fill="#fff" color="#fff" />
      </span>
    )
  }
  if (type === 'callback') {
    return (
      <span className="notif-avatar-badge callback">
        <PhoneCall size={10} color="#fff" />
      </span>
    )
  }
  return (
    <span className="notif-avatar-badge website">
      <Building2 size={10} color="#fff" />
    </span>
  )
}

export default function NotificationBell({
  scope,
  onOpenProfile,
}: {
  scope?: 'community' | 'website'
  onOpenProfile?: (userId: number) => void
}) {
  const { user, openLoginModal } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const query = scope ? `?scope=${scope}` : ''

  const load = useCallback(() => {
    if (!user) {
      setItems([])
      setUnreadCount(0)
      return
    }
    api<{ items: NotificationItem[]; unreadCount: number }>(`/notifications${query}`)
      .then((res) => {
        setItems(res.items ?? [])
        setUnreadCount(res.unreadCount ?? 0)
      })
      .catch(() => {})
  }, [user, query])

  useEffect(() => {
    load()
    if (!user) return
    const timer = window.setInterval(load, 30000)
    return () => window.clearInterval(timer)
  }, [load, user])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const handleToggle = () => {
    if (!user) {
      openLoginModal()
      return
    }
    const next = !open
    setOpen(next)
    if (next) load()
  }

  const handleMarkRead = async (n: NotificationItem) => {
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)))
      setUnreadCount((c) => Math.max(0, c - 1))
      api(`/notifications/${n.id}/read`, { method: 'PATCH' }).catch(() => {})
    }
    setOpen(false)
    if (n.link) navigate(n.link)
  }

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })))
    setUnreadCount(0)
    api(`/notifications/read-all${query}`, { method: 'POST' }).catch(() => {})
  }

  const grouped: Array<{ label: string; rows: NotificationItem[] }> = []
  for (const item of items) {
    const label = getBucket(item.createdAt)
    const last = grouped[grouped.length - 1]
    if (last && last.label === label) last.rows.push(item)
    else grouped.push({ label, rows: [item] })
  }

  return (
    <div className="notif-wrap">
      <button
        type="button"
        className="icon-nav-btn notif-bell-btn"
        onClick={handleToggle}
        aria-label="Notifications"
        title="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open &&
        createPortal(
          <div className="notif-drawer-overlay" onClick={() => setOpen(false)}>
            <aside className="notif-drawer notif-ig-drawer" onClick={(e) => e.stopPropagation()} aria-label="Notifications">
              {/* Instagram-style Top Bar */}
              <div className="notif-ig-topbar">
                <div className="notif-ig-topbar-left">
                  <button
                    type="button"
                    className="notif-ig-back-btn"
                    onClick={() => setOpen(false)}
                    aria-label="Back"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <strong className="notif-ig-heading">Notifications</strong>
                </div>
                {unreadCount > 0 ? (
                  <button type="button" className="notif-mark-all" onClick={handleMarkAllRead}>
                    <Check size={13} /> Mark all read
                  </button>
                ) : (
                  <span className="notif-ig-bell-icon">
                    <Bell size={18} />
                  </span>
                )}
              </div>

              {/* Caught-up / Status Banner */}
              <div className="notif-ig-caughtup">
                <span className="notif-ig-caughtup-circle">
                  <Check size={18} />
                </span>
                <div className="notif-ig-caughtup-text">
                  <strong>{unreadCount === 0 ? "You're all caught up" : `${unreadCount} new notification${unreadCount > 1 ? 's' : ''}`}</strong>
                  <span>
                    {scope === 'community'
                      ? `Activity for ${user?.username ? `@${user.username}` : user?.name || 'your account'}`
                      : `Property updates for ${user?.name || 'your account'}`}
                  </span>
                </div>
              </div>

              {/* Grouped Feed */}
              <div className="notif-list">
                {items.length === 0 ? (
                  <div className="notif-empty">
                    <Bell size={28} color="#d1d5db" />
                    <strong>No notifications yet</strong>
                    <span>
                      {scope === 'community'
                        ? 'Comments, replies, likes, and callbacks will appear here.'
                        : 'Property enquiries, submissions, approvals, and rejections will appear here.'}
                    </span>
                  </div>
                ) : (
                  grouped.map((group) => (
                    <div key={group.label} className="notif-ig-section">
                      <div className="notif-ig-section-title">{group.label}</div>
                      {group.rows.map((n) => {
                        const displayUser = n.actorUsername || n.actorName
                        const canOpenActor = !!(n.actorUserId && onOpenProfile)
                        const handleProfileClick = (e: React.MouseEvent) => {
                          if (!canOpenActor || !n.actorUserId) return
                          e.stopPropagation()
                          if (!n.isRead) {
                            setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)))
                            setUnreadCount((c) => Math.max(0, c - 1))
                            api(`/notifications/${n.id}/read`, { method: 'PATCH' }).catch(() => {})
                          }
                          setOpen(false)
                          onOpenProfile(n.actorUserId)
                        }

                        return (
                          <div
                            key={n.id}
                            className={`notif-ig-row ${n.isRead ? '' : 'unread'}`}
                            onClick={() => handleMarkRead(n)}
                            role="button"
                            tabIndex={0}
                          >
                            {/* Left: Avatar + mini type badge */}
                            <button
                              type="button"
                              className={`notif-ig-avatar ${canOpenActor ? 'clickable' : ''}`}
                              onClick={handleProfileClick}
                              title={canOpenActor ? `View ${n.actorName || 'user'}'s profile` : undefined}
                            >
                              {n.actorAvatar ? (
                                <img src={n.actorAvatar} alt={n.actorName || 'User'} />
                              ) : n.actorName ? (
                                <span>{n.actorName[0].toUpperCase()}</span>
                              ) : (
                                <Building2 size={18} />
                              )}
                              <TypeBadge type={n.type} />
                            </button>

                            {/* Middle: Inline text + timestamp */}
                            <div className="notif-ig-body">
                              <p className="notif-ig-text">
                                {displayUser && (
                                  <button
                                    type="button"
                                    className="notif-ig-user-btn"
                                    onClick={handleProfileClick}
                                  >
                                    {displayUser}
                                  </button>
                                )}{' '}
                                <span>{n.title}</span>
                                {n.message && <> <span className="notif-ig-inline-msg">{n.message}</span></>}{' '}
                                <span className="notif-ig-time">{shortTimeAgo(n.createdAt)}</span>
                              </p>
                            </div>

                            {/* Right: Post thumbnail or action pill */}
                            {n.imageUrl ? (
                              <img src={n.imageUrl} alt="" className="notif-ig-thumb" />
                            ) : canOpenActor ? (
                              <button
                                type="button"
                                className="notif-ig-pill-btn"
                                onClick={handleProfileClick}
                              >
                                Profile
                              </button>
                            ) : (
                              <span className="notif-ig-pill-btn">View</span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ))
                )}
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </div>
  )
}
