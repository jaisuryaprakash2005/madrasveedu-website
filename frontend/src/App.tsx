import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import CompareTray from './components/CompareTray'
import Footer from './components/Footer'
import Header from './components/Header'
import LoginModal from './components/LoginModal'
import MobileBottomNav from './components/MobileBottomNav'
import ToastHost from './components/Toast'
import { useAuth } from './lib/auth'
import { loadShortlist } from './lib/discovery'
import { useScrollReveal } from './lib/scrollReveal'
import Home from './pages/Home'

// Every page except Home is code-split, so the first visit only downloads what it shows.
// Mapbox (search, detail, post) and the large community bundle load on demand.
const Login = lazy(() => import('./pages/Login'))
const MyListings = lazy(() => import('./pages/MyListings'))
const NotFound = lazy(() => import('./pages/NotFound'))
const PostProperty = lazy(() => import('./pages/PostProperty'))
const Profile = lazy(() => import('./pages/Profile'))
const PropertyDetail = lazy(() => import('./pages/PropertyDetail'))
const Register = lazy(() => import('./pages/Register'))
const Search = lazy(() => import('./pages/Search'))
const Shortlist = lazy(() => import('./pages/Shortlist'))
const InfoPage = lazy(() => import('./pages/InfoPage'))
const Community = lazy(() => import('./pages/Community'))
const Builders = lazy(() => import('./pages/Builders'))
const CreateCommunityPost = lazy(() => import('./pages/CreateCommunityPost'))
const Compare = lazy(() => import('./pages/Compare'))

function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-label="Loading page">
      <span className="page-loader-mark" />
    </div>
  )
}

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <PageLoader />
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

/** Keeps every heart button in sync with the signed-in user's shortlist. */
function ShortlistSync() {
  const { user } = useAuth()
  const userId = user?.id ?? null
  useEffect(() => {
    void loadShortlist(userId)
  }, [userId])
  return null
}

const HIDE_SHELL_PATHS = ['/post-property', '/edit-property', '/community']

export default function App() {
  const location = useLocation()
  const hideShell = HIDE_SHELL_PATHS.some((p) => location.pathname.startsWith(p))

  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <div className="zen-scroll-progress" id="zen-scroll-progress" />
      <ScrollToTop />
      <ShortlistSync />
      {!hideShell && <Header />}
      <main id="main-content" className={!hideShell ? 'has-mobile-nav' : ''}>
        {/* Keyed by path so each navigation plays the page-enter transition. */}
        <div className="page-transition" key={location.pathname}>
          <Suspense fallback={<PageLoader />}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/properties" element={<Search />} />
              <Route path="/property/:id" element={<PropertyDetail />} />
              <Route path="/compare" element={<Compare />} />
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
          </Suspense>
        </div>
      </main>
      {!hideShell && <Footer />}
      {!hideShell && <MobileBottomNav />}
      {!hideShell && <CompareTray />}
      <ToastHost />
      <LoginModal />
    </>
  )
}
