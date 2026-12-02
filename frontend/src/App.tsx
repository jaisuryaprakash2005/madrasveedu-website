import { useEffect, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import LoginModal from './components/LoginModal'
import MobileBottomNav from './components/MobileBottomNav'
import { useAuth } from './lib/auth'
import { useScrollReveal } from './lib/scrollReveal'
import Home from './pages/Home'
import Login from './pages/Login'
import MyListings from './pages/MyListings'
import NotFound from './pages/NotFound'
import PostProperty from './pages/PostProperty'
import Profile from './pages/Profile'
import PropertyDetail from './pages/PropertyDetail'
import Register from './pages/Register'
import Search from './pages/Search'
import Shortlist from './pages/Shortlist'
import InfoPage from './pages/InfoPage'
import Community from './pages/Community'
import Builders from './pages/Builders'
import CreateCommunityPost from './pages/CreateCommunityPost'

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="page-loading">Loading…</div>
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  return children
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useScrollReveal()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

const HIDE_SHELL_PATHS = ['/post-property', '/edit-property', '/community']

export default function App() {
  const location = useLocation()
  const hideShell = HIDE_SHELL_PATHS.some((p) => location.pathname.startsWith(p))

  return (
    <>
      <div className="zen-scroll-progress" id="zen-scroll-progress" />
      <ScrollToTop />
      {!hideShell && <Header />}
      <main className={!hideShell ? 'has-mobile-nav' : ''}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/properties" element={<Search />} />
          <Route path="/property/:id" element={<PropertyDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/post-property" element={<Protected><PostProperty /></Protected>} />
          <Route path="/edit-property/:id" element={<Protected><PostProperty /></Protected>} />
          <Route path="/my-listings" element={<Protected><MyListings /></Protected>} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="/shortlist" element={<Protected><Shortlist /></Protected>} />
          <Route path="/community" element={<Community />} />
          <Route path="/community/create" element={<Protected><CreateCommunityPost /></Protected>} />
          <Route path="/builders" element={<Builders />} />
          <Route path="/about-us" element={<InfoPage page="about-us" />} />
          <Route path="/careers" element={<InfoPage page="careers" />} />
          <Route path="/contact-us" element={<InfoPage page="contact-us" />} />
          <Route path="/privacy" element={<InfoPage page="privacy" />} />
          <Route path="/guide" element={<InfoPage page="guide" />} />
          <Route path="/madrasveedu-guide" element={<InfoPage page="guide" />} />
          <Route path="/bridgeguide" element={<InfoPage page="guide" />} />
          <Route path="/blogs" element={<InfoPage page="blogs" />} />
          <Route path="/blogs/:id" element={<InfoPage page="blogs" />} />
          <Route path="/blog/:id" element={<InfoPage page="blogs" />} />
          <Route path="/nri-services" element={<InfoPage page="nri-services" />} />
          <Route path="/how-to-buy" element={<InfoPage page="how-to-buy" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!hideShell && <Footer />}
      {!hideShell && <MobileBottomNav />}
      <LoginModal />
    </>
  )
}
