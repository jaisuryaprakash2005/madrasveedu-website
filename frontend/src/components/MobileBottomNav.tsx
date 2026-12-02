import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Compass, Home, Plus, UserIcon, Users } from './DetailIcons'

export default function MobileBottomNav() {
  const { pathname } = useLocation()
  const { user, openLoginModal } = useAuth()

  const isHome = pathname === '/'
  const isExplore = pathname.startsWith('/properties') || pathname.startsWith('/property/')
  const isCommunity = pathname.startsWith('/community')
  const isProfile = pathname.startsWith('/profile') || pathname.startsWith('/my-listings') || pathname.startsWith('/shortlist')

  return (
    <nav className="mv-mobile-bottom-nav" aria-label="Mobile navigation">
      <Link to="/" className={`mv-mb-item ${isHome ? 'active' : ''}`}>
        <Home size={19} />
        <span>Home</span>
      </Link>
      <Link to="/properties" className={`mv-mb-item ${isExplore ? 'active' : ''}`}>
        <Compass size={19} />
        <span>Explore</span>
      </Link>
      <Link to="/post-property" className="mv-mb-item mv-mb-post" aria-label="Post Property">
        <span className="mv-mb-plus">
          <Plus size={20} strokeWidth={2.5} />
        </span>
        <span>Post</span>
      </Link>
      <Link to="/community" className={`mv-mb-item ${isCommunity ? 'active' : ''}`}>
        <Users size={19} />
        <span>Community</span>
      </Link>
      {user ? (
        <Link to="/profile" className={`mv-mb-item ${isProfile ? 'active' : ''}`}>
          <UserIcon size={19} />
          <span>Profile</span>
        </Link>
      ) : (
        <button type="button" className="mv-mb-item" onClick={openLoginModal}>
          <UserIcon size={19} />
          <span>Profile</span>
        </button>
      )}
    </nav>
  )
}
