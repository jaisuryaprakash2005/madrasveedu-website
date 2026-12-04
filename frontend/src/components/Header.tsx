import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/logo.png'
import logoWhite from '../assets/logo-white.png'
import { useAuth } from '../lib/auth'
import NotificationBell from './NotificationBell'
import ProfileModal from './ProfileModal'

const NAV = [
  {
    to: '/properties?listingType=sale',
    label: 'Buy',
    sub: [
      { label: 'Apartments', desc: 'Ready & under-construction flats', to: '/properties?listingType=sale&propertyType=apartment' },
      { label: 'Independent Houses', desc: 'Standalone homes for families', to: '/properties?listingType=sale&propertyType=independent_house' },
      { label: 'Villas', desc: 'Gated community & luxury villas', to: '/properties?listingType=sale&propertyType=villa' },
      { label: 'Plots & Land', desc: 'DTCP / CMDA approved plots', to: '/properties?listingType=sale&propertyType=plot' },
    ],
  },
  {
    to: '/properties?listingType=rent',
    label: 'Rent',
    sub: [
      { label: 'Apartments for Rent', desc: 'Furnished & semi-furnished flats', to: '/properties?listingType=rent&propertyType=apartment' },
      { label: 'Independent Houses', desc: 'Spacious family homes', to: '/properties?listingType=rent&propertyType=independent_house' },
      { label: 'Villas for Rent', desc: 'Premium rental villas', to: '/properties?listingType=rent&propertyType=villa' },
    ],
  },
  {
    to: '/properties?propertyType=commercial_office,commercial_shop',
    label: 'Commercial',
    sub: [
      { label: 'Office Spaces', desc: 'IT parks & corporate offices', to: '/properties?propertyType=commercial_office' },
      { label: 'Shops & Showrooms', desc: 'High-street retail spaces', to: '/properties?propertyType=commercial_shop' },
    ],
  },
  {
    to: '/properties?propertyType=plot',
    label: 'Plots',
    sub: [
      { label: 'Residential Plots', desc: 'Build your dream home in Chennai', to: '/properties?propertyType=plot&listingType=sale' },
      { label: 'All Listings', desc: 'Browse all verified properties', to: '/properties' },
    ],
  },
]

export default function Header() {
  const { user, logout, openLoginModal } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [activeMega, setActiveMega] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const megaTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    setMenuOpen(false)
    setNavOpen(false)
    setActiveMega(null)
  }, [location])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const current = location.pathname + location.search
  // On the home page the header floats transparently over the cinematic hero until the user scrolls.
  const onHero = location.pathname === '/' && !scrolled && !navOpen

  return (
    <header className={`site-header ${scrolled ? 'scrolled' : ''} ${onHero ? 'on-hero' : ''}`}>
      <div className="container header-inner">
        <button className="nav-toggle" aria-label="Menu" onClick={() => setNavOpen((v) => !v)}>
          <span /><span /><span />
        </button>
        <Link to="/" className="brand" aria-label="MadrasVeedu home">
          <img src={onHero ? logoWhite : logo} alt="MadrasVeedu.com" />
        </Link>
        <nav className={`main-nav ${navOpen ? 'open' : ''}`}>
          {NAV.map((n) => (
            <div
              key={n.label}
              className="nav-item"
              onMouseEnter={() => {
                window.clearTimeout(megaTimer.current)
                setActiveMega(n.label)
              }}
              onMouseLeave={() => {
                megaTimer.current = window.setTimeout(() => setActiveMega(null), 140)
              }}
            >
              <NavLink
                to={n.to}
                className={() => (current === n.to ? 'active' : '')}
                onClick={() => setNavOpen(false)}
              >
                {n.label} <span className="nav-caret">▾</span>
              </NavLink>
              {activeMega === n.label && (
                <div className="mega-menu">
                  {n.sub.map((s) => (
                    <Link key={s.label} to={s.to} className="mega-link" onClick={() => setNavOpen(false)}>
                      <strong>{s.label}</strong>
                      <small>{s.desc}</small>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          {/* Community */}
          <div className="nav-item">
            <NavLink
              to="/community"
              className={({ isActive }) => isActive ? 'active' : ''}
              onClick={() => setNavOpen(false)}
            >
              Community
            </NavLink>
          </div>
          <div className="nav-mobile-extras">
            <Link to="/shortlist" className="btn btn-ghost btn-sm" onClick={() => setNavOpen(false)}>
              ♡ Shortlisted
            </Link>
            <Link to="/post-property" className="btn btn-primary btn-sm" onClick={() => setNavOpen(false)}>
              Post Property FREE
            </Link>
          </div>
        </nav>
        {navOpen && <div className="nav-backdrop" onClick={() => setNavOpen(false)} aria-hidden="true" />}
        <div className="header-actions">
          <NotificationBell scope="website" />
          <Link to="/shortlist" className="icon-nav-btn" aria-label="Shortlisted properties" title="Shortlisted">
            ♡
          </Link>
          <Link to="/post-property" className="btn btn-primary btn-post">
            Post Property <span className="free-tag">FREE</span>
          </Link>
          {user ? (
            <div className="user-menu" ref={menuRef}>
              <button className="avatar-btn" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen}>
                <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
                <span className="user-name">{user.name.split(' ')[0]}</span>
              </button>
              {menuOpen && (
                <div className="dropdown">
                  <div className="dropdown-head">
                    <strong>{user.name}</strong>
                    {user.phone ? <small>+91 {user.phone}</small> : null}
                    {user.email ? <small>{user.email}</small> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      setProfileOpen(true)
                    }}
                  >
                    {user.email ? 'Edit Profile / Email' : '+ Add Gmail / Email'}
                  </button>
                  <Link to="/my-listings">My Listings</Link>
                  <Link to="/shortlist">Shortlisted</Link>
                  <Link to="/post-property">Post a Property</Link>
                  <button
                    onClick={() => {
                      logout()
                      navigate('/')
                    }}
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={openLoginModal}>Login</button>
          )}
        </div>
      </div>
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </header>
  )
}
