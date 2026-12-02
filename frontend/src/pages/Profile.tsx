import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ProfileModal from '../components/ProfileModal'
import { ArrowLeft, Building2, ChevronRight, Heart, HelpCircle, Plus, UserIcon, Users } from '../components/DetailIcons'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'

export default function Profile() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [editOpen, setEditOpen] = useState(false)
  const [counts, setCounts] = useState({ posts: 0, saved: 0, props: 0 })

  useEffect(() => {
    if (!user) return
    Promise.allSettled([
      api<{ items: unknown[] }>('/community/posts/my'),
      api<{ items: unknown[] }>('/shortlist'),
      api<{ items: unknown[] }>('/my/properties'),
    ]).then(([pRes, sRes, prRes]) => {
      setCounts({
        posts: pRes.status === 'fulfilled' ? (pRes.value.items?.length ?? 0) : 0,
        saved: sRes.status === 'fulfilled' ? (sRes.value.items?.length ?? 0) : 0,
        props: prRes.status === 'fulfilled' ? (prRes.value.items?.length ?? 0) : 0,
      })
    })
  }, [user])

  if (!user) return null

  return (
    <div className="mv-profile-page">
      <div className="mv-profile-hero">
        <div className="mv-profile-hero-inner">
          <div className="mv-profile-avatar">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} />
            ) : (
              <span>{(user.name || 'U').charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className="mv-profile-info">
            <h1>{user.name}</h1>
            <p>{user.email || user.phone || (user.username ? `@${user.username}` : 'MadrasVeedu Member')}</p>
            <button type="button" className="mv-profile-edit-btn" onClick={() => setEditOpen(true)}>
              ✎ Edit Profile
            </button>
          </div>
        </div>
      </div>

      <div className="container mv-profile-body">
        <div className="mv-profile-stats">
          <Link to="/community" className="mv-profile-stat">
            <strong>{counts.posts}</strong>
            <span>Posts</span>
          </Link>
          <Link to="/shortlist" className="mv-profile-stat">
            <strong>{counts.saved}</strong>
            <span>Saved</span>
          </Link>
          <Link to="/my-listings" className="mv-profile-stat">
            <strong>{counts.props}</strong>
            <span>Properties</span>
          </Link>
        </div>

        <div className="mv-profile-menu">
          <Link to="/my-listings" className="mv-profile-row">
            <span className="mv-profile-row-left"><Building2 size={18} /> My Properties</span>
            <ChevronRight size={17} className="muted" />
          </Link>
          <Link to="/shortlist" className="mv-profile-row">
            <span className="mv-profile-row-left"><Heart size={18} /> Saved Properties</span>
            <ChevronRight size={17} className="muted" />
          </Link>
          <Link to="/community" className="mv-profile-row">
            <span className="mv-profile-row-left"><Users size={18} /> My Community Posts</span>
            <ChevronRight size={17} className="muted" />
          </Link>
          <Link to="/post-property" className="mv-profile-row">
            <span className="mv-profile-row-left"><Plus size={18} /> Post Property Free</span>
            <ChevronRight size={17} className="muted" />
          </Link>
          <button type="button" className="mv-profile-row" onClick={() => setEditOpen(true)}>
            <span className="mv-profile-row-left"><UserIcon size={18} /> Account Settings</span>
            <ChevronRight size={17} className="muted" />
          </button>
          <Link to="/contact-us" className="mv-profile-row">
            <span className="mv-profile-row-left"><HelpCircle size={18} /> Help &amp; Support</span>
            <ChevronRight size={17} className="muted" />
          </Link>
          <button
            type="button"
            className="mv-profile-row danger"
            onClick={() => {
              logout()
              navigate('/')
            }}
          >
            <span className="mv-profile-row-left"><ArrowLeft size={18} /> Logout</span>
          </button>
        </div>
      </div>

      <ProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
    </div>
  )
}
