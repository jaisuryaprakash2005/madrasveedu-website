import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Activity,
  Armchair,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Baby,
  Bath,
  BookOpen,
  Building2,
  Calculator,
  Camera,
  Car,
  Check,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CloudRain,
  Compass,
  Dumbbell,
  ExternalLink,
  FileText,
  Film,
  Flame,
  Footprints,
  GraduationCap,
  Heart,
  HelpCircle,
  Info,
  Layers,
  List,
  MapIcon,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  PhoneCall,
  Plane,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Train,
  Trees,
  Trophy,
  Video,
  Waves,
  Wifi,
  Wrench,
  X,
  Zap,
} from '../components/DetailIcons'
import { SinglePropertyMap } from '../components/PropertyMap'
import StatusBadge from '../components/StatusBadge'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { recordView, shortlistStore } from '../lib/discovery'
import { CompareButton } from '../components/PropertyActions'
import {
  FURNISHING_LABEL,
  POSTED_BY_LABEL,
  PROPERTY_TYPE_LABEL,
  formatDate,
  formatPrice,
  pricePerSqft,
} from '../lib/format'
import type { Property } from '../lib/types'
import styles from './PropertyDetail.module.css'

interface UnitConfig {
  bhk?: string
  area?: string
  carpetArea?: string
  price?: string
  bathrooms?: string
  balconies?: string
  status?: string
}

interface NearbyPlace {
  name: string
  category: string
  distance: string
  icon?: string
}

/* ── Contextual Amenity Icon Resolver ───────────────────────────────── */
function getAmenityIcon(name = '') {
  const n = String(name).toLowerCase()
  if (n.includes('gym') || n.includes('fitness') || n.includes('workout')) return <Dumbbell size={18} />
  if (n.includes('pool') || n.includes('swim')) return <Waves size={18} />
  if (n.includes('club') || n.includes('community') || n.includes('hall')) return <Building2 size={18} />
  if (n.includes('garden') || n.includes('lawn') || n.includes('green') || n.includes('tree')) return <Trees size={18} />
  if (n.includes('play') || n.includes('kid') || n.includes('child') || n.includes('creche')) return <Baby size={18} />
  if (n.includes('power') || n.includes('backup') || n.includes('generator') || n.includes('electric')) return <Zap size={18} />
  if (n.includes('secur') || n.includes('cctv') || n.includes('guard') || n.includes('gated')) return <ShieldCheck size={18} />
  if (n.includes('park') || n.includes('car') || n.includes('garage')) return <Car size={18} />
  if (n.includes('lift') || n.includes('elevator')) return <ArrowUpDown size={18} />
  if (n.includes('jog') || n.includes('walk') || n.includes('track')) return <Footprints size={18} />
  if (n.includes('game') || n.includes('indoor') || n.includes('tennis') || n.includes('badminton') || n.includes('court')) return <Trophy size={18} />
  if (n.includes('water') || n.includes('harvest') || n.includes('rain')) return <CloudRain size={18} />
  if (n.includes('gas') || n.includes('pipe') || n.includes('fire')) return <Flame size={18} />
  if (n.includes('wifi') || n.includes('internet') || n.includes('broadband')) return <Wifi size={18} />
  if (n.includes('spa') || n.includes('sauna') || n.includes('jacuzzi')) return <Bath size={18} />
  if (n.includes('library') || n.includes('read') || n.includes('book')) return <BookOpen size={18} />
  if (n.includes('maint') || n.includes('waste') || n.includes('clean') || n.includes('staff')) return <Wrench size={18} />
  if (n.includes('senior') || n.includes('sit') || n.includes('gazebo')) return <Armchair size={18} />
  if (n.includes('intercom') || n.includes('phone')) return <PhoneCall size={18} />
  if (n.includes('vastu') || n.includes('vaastu')) return <Compass size={18} />
  return <Sparkles size={18} />
}

const TABS = [
  { id: 'overview', label: 'Overview', Icon: FileText },
  { id: 'floor-plans', label: 'Floor Plan', Icon: Layers },
  { id: 'amenities', label: 'Amenities', Icon: Sparkles },
  { id: 'gallery', label: 'Gallery', Icon: Camera },
  { id: 'home-loan', label: 'Home Loan', Icon: Calculator },
  { id: 'payment-plans', label: 'Payment Plans', Icon: FileText },
  { id: 'neighbourhood', label: 'Neighbourhood', Icon: Compass },
  { id: 'brochure', label: 'Brochure', Icon: MessageCircle },
  { id: 'builder', label: 'Builder', Icon: Building2 },
  { id: 'faq', label: 'FAQ', Icon: HelpCircle },
] as const

function formatIndianCurrency(num: number): string {
  if (!num || Number.isNaN(num)) return '₹ 0'
  if (num >= 10_000_000) {
    return `₹ ${(num / 10_000_000).toFixed(2).replace(/\.00$/, '')} Cr`
  }
  if (num >= 100_000) {
    return `₹ ${(num / 100_000).toFixed(2).replace(/\.00$/, '')} Lac`
  }
  return `₹ ${Math.round(num).toLocaleString('en-IN')}`
}

function getYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/)
  return match ? `https://www.youtube.com/embed/${match[1]}` : null
}

function renderNearbyIcon(iconKey = '', category = '') {
  const key = iconKey || category.toLowerCase()
  if (key === 'train' || key === 'transit') return <Train size={16} />
  if (key === 'hospital') return <Plus size={16} />
  if (key === 'healthcare') return <Activity size={16} />
  if (key === 'school' || key === 'education') return <GraduationCap size={16} />
  if (key === 'shopping-bag' || key === 'mall' || key === 'mall / market') return <ShoppingBag size={16} />
  if (key === 'plane' || key === 'airport') return <Plane size={16} />
  return <MapPin size={16} />
}

const WhatsAppSvg = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.455 5.711 1.456h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
)

export default function PropertyDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, openLoginModal } = useAuth()

  const [property, setProperty] = useState<Property | null>(null)
  const [similarProperties, setSimilarProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [activeTab, setActiveTab] = useState<string>('overview')
  const [activeImg, setActiveImg] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [galleryTab, setGalleryTab] = useState<'photos' | 'videos' | 'plans'>('photos')

  /* Unit / Floor Plan Enquiry Modal */
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false)
  const [enquiryUnitTitle, setEnquiryUnitTitle] = useState('')
  const [modalMessage, setModalMessage] = useState('')
  const [modalSending, setModalSending] = useState(false)
  const [modalSent, setModalSent] = useState('')
  const [modalError, setModalError] = useState('')

  /* Callback Form state */
  const [leadName, setLeadName] = useState('')
  const [leadPhone, setLeadPhone] = useState('')
  const [leadEmail, setLeadEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  /* Interactive Home Loan Calculator state */
  const [loanAmount, setLoanAmount] = useState(5_000_000)
  const [loanTenure, setLoanTenure] = useState(20)
  const [tenureUnit, setTenureUnit] = useState<'years' | 'months'>('years')
  const [interestRate, setInterestRate] = useState(8.5)

  /* Neighbourhood state */
  const [locationTab, setLocationTab] = useState<'radar' | 'map' | 'places'>('radar')
  const [allPlacesCategory, setAllPlacesCategory] = useState('all')

  /* Payment plan modal & BHK view mode */
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [bhkViewMode, setBhkViewMode] = useState<'columns' | 'table'>('columns')

  /* FAQ Accordion */
  const [openFaq, setOpenFaq] = useState<number>(0)

  /* Sticky Header Scroll state & Scroll-spy refs */
  const [scrolled, setScrolled] = useState(false)
  const isClickScrollingRef = useRef(false)
  const clickScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tabListRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let animationFrameId: number | null = null

    const handleScroll = () => {
      if (animationFrameId) return
      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = null
        setScrolled(window.scrollY > 220)
        if (isClickScrollingRef.current) return

        const isNearBottom =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80

        let currentActive: string = TABS[0].id
        if (isNearBottom) {
          for (let i = TABS.length - 1; i >= 0; i -= 1) {
            if (document.getElementById(TABS[i].id)) {
              currentActive = TABS[i].id
              break
            }
          }
        } else {
          const offset = 210
          for (let i = 0; i < TABS.length; i += 1) {
            const el = document.getElementById(TABS[i].id)
            if (el && el.getBoundingClientRect().top <= offset) {
              currentActive = TABS[i].id
            }
          }
        }

        setActiveTab((prev) => {
          if (prev !== currentActive) {
            const activeTabBtn = document.getElementById(`tab-btn-${currentActive}`)
            if (activeTabBtn && tabListRef.current) {
              activeTabBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
            }
            return currentActive
          }
          return prev
        })
      })
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (animationFrameId) cancelAnimationFrame(animationFrameId)
      if (clickScrollTimerRef.current) clearTimeout(clickScrollTimerRef.current)
    }
  }, [])

  useEffect(() => {
    setLoading(true)
    setProperty(null)
    setError('')
    setActiveImg(0)
    setSubmitted(false)
    api<{ property: Property; similar: Property[] }>(`/properties/${id}`)
      .then((r) => {
        setProperty(r.property)
        setSimilarProperties(r.similar ?? [])
        recordView(r.property)
        if (r.property.price > 0) {
          setLoanAmount(Math.round(r.property.price * 0.8))
        }
        window.scrollTo({ top: 0, behavior: 'smooth' })
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, user])

  useEffect(() => {
    if (user) {
      setLeadName((prev) => prev || user.name || '')
      setLeadPhone((prev) => prev || user.phone || '')
      setLeadEmail((prev) => prev || user.email || '')
    }
  }, [user])

  useEffect(() => {
    if (property) document.title = `${property.title} | MadrasVeedu`
    return () => {
      document.title = 'MadrasVeedu — Property in Chennai'
    }
  }, [property])

  const loanStats = useMemo(() => {
    const P = Number(loanAmount) || 0
    const r = (Number(interestRate) || 8.5) / (12 * 100)
    const n = tenureUnit === 'months' ? Number(loanTenure) || 240 : (Number(loanTenure) || 20) * 12

    if (P <= 0 || r <= 0 || n <= 0) {
      return { emi: 0, totalPayment: 0, totalInterest: 0, principalRatio: 50, interestRatio: 50 }
    }

    const emi = Math.round((P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1))
    const totalPayment = emi * n
    const totalInterest = Math.max(0, totalPayment - P)
    const principalRatio = totalPayment > 0 ? (P / totalPayment) * 100 : 50
    const interestRatio = totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 50

    return { emi, totalPayment, totalInterest, principalRatio, interestRatio }
  }, [loanAmount, loanTenure, tenureUnit, interestRate])

  const ex = (property?.extraDetails ?? {}) as Record<string, unknown>
  const isPlot = property?.propertyType === 'plot'

  const activeUnitConfigs = useMemo<UnitConfig[]>(() => {
    if (!property || isPlot) return []
    if (Array.isArray(ex.unitConfigurations) && ex.unitConfigurations.length > 0) {
      return ex.unitConfigurations as UnitConfig[]
    }
    const bhkLabel = property.bhk ? `${property.bhk} BHK` : String(ex.bedroom || '2 BHK')
    return [
      {
        bhk: bhkLabel,
        area: property.areaSqft ? `${property.areaSqft.toLocaleString('en-IN')} sq.ft` : 'Standard',
        carpetArea: ex.carpetArea ? `${String(ex.carpetArea)} sq.ft` : '',
        price: formatPrice(property.price, property.listingType),
        bathrooms: property.bathrooms ? String(property.bathrooms) : '2',
        balconies: ex.balconies ? String(ex.balconies) : '1',
        status: String(ex.propertyStatus || 'Ready to Move'),
      },
    ]
  }, [property, isPlot, ex])

  if (loading) {
    return (
      <div className={styles.loadingWrap}>
        <div className={styles.spinner} />
        <p>Loading property details...</p>
      </div>
    )
  }

  if (error || !property) {
    return (
      <div className={styles.loadingWrap}>
        <Building2 size={48} color="#94a3b8" />
        <h2 style={{ margin: '10px 0 4px', color: 'var(--ink)', fontSize: '22px' }}>Property Not Found</h2>
        <p style={{ color: 'var(--muted)', margin: 0, fontSize: '14px' }}>
          {error || 'The requested property could not be found or may have been unlisted.'}
        </p>
        <Link to="/properties" className={styles.backBtn} style={{ marginTop: '14px' }}>
          <ArrowLeft size={16} /> Back to Listings
        </Link>
      </div>
    )
  }

  const p = property
  const images = p.images.filter(Boolean)
  const floorPlans = Array.isArray(ex.floorPlanImages) ? (ex.floorPlanImages as string[]).filter(Boolean) : []
  const paymentPlanImages = Array.isArray(ex.paymentPlanImages)
    ? (ex.paymentPlanImages as string[]).filter(Boolean)
    : ex.paymentPlanImage
      ? [String(ex.paymentPlanImage)]
      : []
  const saved = Boolean(p.isShortlisted)
  const formattedPrice = formatPrice(p.price, p.listingType)
  const perSqftText = ex.pricePerSqft
    ? `₹${Number(ex.pricePerSqft).toLocaleString('en-IN')}/sq.ft`
    : pricePerSqft(p)
  const builderName = String(ex.builderName || '')
  const propertyStatus = String(ex.propertyStatus || 'Available')
  const possessionDate = String(ex.possessionDate || '')
  const reraNumber = String(ex.reraNumber || '')
  const maintenanceCharge = String(ex.maintenanceCharge || '')
  const propertyVideo = String(ex.propertyVideo || '')
  const embedVideoUrl = getYouTubeEmbedUrl(propertyVideo)
  const paymentPlanText = String(ex.paymentPlanText || '')
  const amenitiesText = String(ex.amenitiesText || '')

  const requireAuth = () => {
    if (!user) {
      openLoginModal()
      return false
    }
    return true
  }

  const handleSave = async () => {
    if (!requireAuth()) return
    const next = !saved
    setProperty({ ...p, isShortlisted: next })
    try {
      await api(`/shortlist/${p.id}`, { method: next ? 'POST' : 'DELETE' })
      // Keep heart buttons on cards elsewhere in sync.
      shortlistStore.set((ids) => (next ? [...new Set([...ids, p.id])] : ids.filter((x) => x !== p.id)))
    } catch {
      setProperty({ ...p, isShortlisted: !next })
    }
  }

  const handleOpenEnquiry = (unit = '') => {
    setEnquiryUnitTitle(unit)
    setModalMessage(
      unit
        ? `I'm interested in ${unit} at ${p.title} (${p.locality}, ${p.city}). Please share floor plans and pricing.`
        : `I'm interested in ${p.title}. Please contact me.`,
    )
    setModalSent('')
    setModalError('')
    setEnquiryModalOpen(true)
  }

  const handleModalSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!leadPhone.trim()) {
      setModalError('Please enter your phone number.')
      return
    }
    setModalSending(true)
    setModalError('')
    try {
      const r = await api<{ message: string }>(`/properties/${p.id}/enquiries`, {
        method: 'POST',
        body: {
          name: leadName.trim() || 'Interested Buyer',
          phone: leadPhone.trim(),
          email: leadEmail.trim() || user?.email || '',
          message: modalMessage.trim(),
        },
      })
      setModalSent(r.message || 'Enquiry sent! The seller will reach out shortly.')
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Failed to send enquiry.')
    } finally {
      setModalSending(false)
    }
  }

  const scrollToContact = () => {
    const el = document.getElementById('callbackCard')
    if (el) {
      const y = el.getBoundingClientRect().top + window.pageYOffset - 190
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId)
    isClickScrollingRef.current = true
    if (clickScrollTimerRef.current) clearTimeout(clickScrollTimerRef.current)
    clickScrollTimerRef.current = setTimeout(() => {
      isClickScrollingRef.current = false
    }, 750)

    const activeTabBtn = document.getElementById(`tab-btn-${tabId}`)
    if (activeTabBtn && tabListRef.current) {
      activeTabBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }

    const el = document.getElementById(tabId)
    if (el) {
      const y = el.getBoundingClientRect().top + window.pageYOffset - 195
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    if (!leadPhone.trim()) {
      setErrorMsg('Please enter your 10-digit mobile number.')
      return
    }
    setSending(true)
    try {
      await api<{ message: string }>(`/properties/${p.id}/enquiries`, {
        method: 'POST',
        body: {
          name: leadName.trim() || 'Interested Buyer',
          phone: leadPhone.trim(),
          email: leadEmail.trim() || user?.email || '',
          message: `Callback request for ${p.title} (${p.locality}, ${p.city})`,
        },
      })
      setSubmitted(true)
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to submit enquiry. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const shareUrl = window.location.href
  const shareTitle = `${p.title} in ${p.locality}, ${p.city} | MadrasVeedu`

  const handleShareClick = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, url: shareUrl })
      } catch {
        // user cancelled share sheet
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl)
      alert('Link copied to clipboard!')
    }
  }

  const shareLinks = {
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareTitle} ${shareUrl}`)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
    gmail: `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(`Check out this property on MadrasVeedu: ${shareUrl}`)}`,
  }

  const userHighlights = ex.propertyHighlights
    ? String(ex.propertyHighlights)
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : []

  const nearbyDefault: NearbyPlace[] = [
    { name: `${p.locality || p.city || 'City'} Railway / Metro`, category: 'Transit', distance: '800 m', icon: 'train' },
    { name: `${p.locality || 'City'} Multi-Speciality Hospital`, category: 'Healthcare', distance: '1.3 km', icon: 'hospital' },
    { name: `${p.locality || 'City'} Public School`, category: 'Education', distance: '1.6 km', icon: 'school' },
    { name: `${p.locality || p.city || 'City'} Community Club`, category: 'Others', distance: '1.7 km', icon: 'map-pin' },
    { name: 'Chennai International Airport', category: 'Airport', distance: '22 km', icon: 'plane' },
    { name: 'Supermarket & Daily Needs', category: 'Mall / Market', distance: '1.2 km', icon: 'shopping-bag' },
  ]
  const nearbyData: NearbyPlace[] =
    Array.isArray(ex.nearbyPlaces) && ex.nearbyPlaces.length > 0
      ? (ex.nearbyPlaces as NearbyPlace[])
      : nearbyDefault

  const CAT_MAP: Record<string, string> = {
    transit: 'commute',
    commute: 'commute',
    healthcare: 'healthcare',
    education: 'education',
    'mall / market': 'shopping',
    shopping: 'shopping',
    food: 'food',
    'food & dining': 'food',
  }
  const neighbourhoodPoints: Record<string, { name: string; dist: string }[]> = {
    commute: [],
    healthcare: [],
    education: [],
    shopping: [],
    food: [],
  }
  nearbyData.forEach((pl) => {
    const bucket = CAT_MAP[(pl.category || '').toLowerCase()]
    if (bucket) neighbourhoodPoints[bucket].push({ name: pl.name, dist: pl.distance })
  })

  const faqs = [
    {
      q: `What is the possession status for ${p.title}?`,
      a: possessionDate
        ? `The scheduled possession date is ${possessionDate} (Status: ${propertyStatus}).`
        : `The current status is ${propertyStatus}. Contact the ${POSTED_BY_LABEL[p.postedBy] ?? 'seller'} for exact handover timelines.`,
    },
    {
      q: `What is the RERA registration / verification status?`,
      a: reraNumber
        ? `The official RERA registration number for this property is ${reraNumber}.`
        : `Every listing on MadrasVeedu is reviewed by our admin team. Statutory approvals can be requested directly from the seller.`,
    },
    {
      q: `What is the expected price and maintenance charges?`,
      a: `The listed price is ${formattedPrice}${perSqftText ? ` (${perSqftText})` : ''}${maintenanceCharge ? ` with maintenance charges of ₹${maintenanceCharge}/month` : ''}.`,
    },
    {
      q: `What configuration and area details apply to ${p.title}?`,
      a: isPlot
        ? `This is a ${String(ex.plotType || 'Plot')} spanning ${p.areaSqft.toLocaleString('en-IN')} sq.ft${ex.roadFacing ? ` with ${String(ex.roadFacing)} road facing` : ''}.`
        : `This unit is a ${p.bhk ? `${p.bhk} BHK` : String(ex.bedroom || 'residential')} configuration spanning ${p.areaSqft.toLocaleString('en-IN')} sq.ft with ${p.bathrooms ?? 2} bathrooms and ${FURNISHING_LABEL[p.furnishing] ?? p.furnishing} furnishing.`,
    },
    {
      q: `What amenities are available at ${p.title}?`,
      a:
        p.amenities.length > 0
          ? `Verified amenities include: ${p.amenities.join(', ')}.`
          : `Please enquire directly with the seller for the full community amenities breakdown.`,
    },
    {
      q: `Where is ${p.title} located?`,
      a: `The property is located at ${[p.address, p.locality, p.city, String(ex.postalCode || '')].filter(Boolean).join(', ')}.`,
    },
  ]

  const CARD_POSITIONS = ['cardTopLeft', 'cardTopRight', 'cardMidLeft', 'cardMidRight', 'cardBottomLeft', 'cardBottomRight'] as const

  return (
    <div className={styles.pageWrap}>
      {/* ── STICKY SUB-NAVBAR ─────────────────────────────────────────── */}
      <div className={`${styles.stickyHeaderWrapper} ${scrolled ? styles.stickyHeaderScrolled : ''}`}>
        <div className={styles.topBackNav}>
          <div className={styles.topBackInner}>
            <div className={styles.leftNavGroup}>
              {scrolled ? (
                <div className={styles.scrolledPropertyPill}>
                  {images[0] && <img src={images[0]} alt={p.title} className={styles.scrolledThumb} />}
                  <div className={styles.scrolledMeta}>
                    <span className={styles.scrolledTitle} title={p.title}>{p.title}</span>
                    <span className={styles.scrolledLocation}>
                      <MapPin size={11} />
                      <span>{p.locality}, {p.city}</span>
                    </span>
                  </div>
                  <span className={styles.scrolledPrice}>{formattedPrice}</span>
                </div>
              ) : (
                <nav className={styles.breadcrumb} aria-label="Breadcrumb">
                  <Link to="/">Home</Link>
                  <ChevronRight size={13} className={styles.breadSep} />
                  <Link to={`/properties?listingType=${p.listingType}`}>
                    {p.listingType === 'rent' ? 'Rent' : 'Buy'}
                  </Link>
                  <ChevronRight size={13} className={styles.breadSep} />
                  <Link to={`/properties?locality=${encodeURIComponent(p.locality)}`}>{p.locality}</Link>
                  <ChevronRight size={13} className={styles.breadSep} />
                  <span className={styles.currentCrumb} title={p.title}>{p.title}</span>
                </nav>
              )}
            </div>

            <div className={styles.rightNavGroup}>
              <button
                type="button"
                className={`${styles.navActionBtn} ${saved ? styles.navActionBtnSaved : ''}`}
                onClick={handleSave}
                title={saved ? 'Shortlisted' : 'Save Property'}
              >
                <Heart size={15} fill={saved ? '#e11d48' : 'none'} color={saved ? '#e11d48' : '#4a3537'} />
                <span className={styles.navActionLabel}>{saved ? 'Saved' : 'Save'}</span>
              </button>

              {p.status === 'approved' && <CompareButton id={p.id} withLabel className={styles.navActionBtn} />}

              <button type="button" className={styles.navActionBtn} onClick={handleShareClick} title="Share Property">
                <Share2 size={15} color="#4a3537" />
                <span className={styles.navActionLabel}>Share</span>
              </button>

              <button type="button" className={styles.navContactBtn} onClick={scrollToContact}>
                <Phone size={14} />
                <span>Contact Seller</span>
              </button>
            </div>
          </div>
        </div>

        <nav className={styles.subTabsNav} aria-label="Property sections">
          <div ref={tabListRef} className={styles.tabList}>
            {TABS.map((tab) => {
              const TabIcon = tab.Icon
              return (
                <button
                  key={tab.id}
                  id={`tab-btn-${tab.id}`}
                  type="button"
                  className={`${styles.tabBtn} ${activeTab === tab.id ? styles.tabBtnActive : ''}`}
                  onClick={() => handleTabClick(tab.id)}
                >
                  <TabIcon size={14} className={styles.tabIcon} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </nav>
      </div>

      {/* ── MAIN 2-COLUMN CONTAINER ───────────────────────────────────── */}
      <div className={styles.mainContent}>
        {p.isOwner && p.status !== 'approved' && (
          <div className={`alert ${p.status === 'rejected' ? 'alert-error' : 'alert-info'}`} style={{ marginBottom: 18 }}>
            <StatusBadge status={p.status} />{' '}
            {p.status === 'pending'
              ? 'Only you can see this listing. It will be visible to everyone once our admin team approves it.'
              : `This listing was not approved: ${p.rejectionReason ?? 'no reason given'}. Edit it and resubmit.`}
            <Link to={`/edit-property/${p.id}`} className="alert-link">Edit listing</Link>
          </div>
        )}

        <div className={styles.twoColLayout}>
          {/* LEFT / MAIN COLUMN */}
          <main className={styles.rightMainCol}>
            {/* 1. HERO IMAGE */}
            <div className={styles.heroImageSection}>
              <div className={styles.imageCard}>
                {p.isFeatured && <span className={styles.featuredBadge}>Featured</span>}
                <img
                  src={images[activeImg] || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&q=80'}
                  alt=""
                  className={styles.heroImgBlurBg}
                  aria-hidden="true"
                />
                <img
                  src={images[activeImg] || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&q=80'}
                  alt={p.title}
                  className={styles.heroImg}
                  onClick={() => setLightboxOpen(true)}
                  style={{ cursor: 'pointer' }}
                />

                <div className={styles.imageTopActions}>
                  <button
                    type="button"
                    className={`${styles.imageHeartBtn} ${saved ? styles.imageHeartBtnActive : ''}`}
                    onClick={handleSave}
                    title={saved ? 'Saved' : 'Save Property'}
                  >
                    <Heart size={16} fill={saved ? '#ffffff' : 'none'} color="#ffffff" />
                  </button>
                  <button
                    type="button"
                    className={styles.imageShareBtn}
                    onClick={handleShareClick}
                    title="Share Property"
                  >
                    <Share2 size={16} color="#ffffff" />
                  </button>
                </div>

                <div className={styles.imageBottomPills}>
                  <button type="button" className={styles.pillBtn} onClick={() => handleTabClick('gallery')}>
                    <Camera size={14} />
                    <span>{images.length || 1} Photos</span>
                  </button>
                  {Boolean(propertyVideo) && (
                    <button
                      type="button"
                      className={styles.pillBtn}
                      onClick={() => {
                        handleTabClick('gallery')
                        setGalleryTab('videos')
                      }}
                    >
                      <Video size={14} />
                      <span>Video Tour</span>
                    </button>
                  )}
                  <button type="button" className={styles.pillBtn} onClick={() => handleTabClick('neighbourhood')}>
                    <Compass size={14} />
                    <span>Map</span>
                  </button>
                  <button
                    type="button"
                    className={styles.pillBtn}
                    onClick={() => {
                      const waText = encodeURIComponent(
                        `Hi MadrasVeedu, I would like to receive the official brochure and price sheet for ${p.title} (${shareUrl})`,
                      )
                      window.open(`https://wa.me/919176663200?text=${waText}`, '_blank', 'noopener,noreferrer')
                    }}
                  >
                    <MessageCircle size={14} />
                    <span>Brochure</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 2. TITLE, PRICE & KEY HEADER CARD */}
            <div className={styles.propertyHeaderCard}>
              <div className={styles.headerLeft}>
                <h1 className={styles.propertyTitle}>{p.title}</h1>
                <div className={styles.propertyLoc}>
                  <MapPin size={16} className={styles.locPin} />
                  <span>{[p.address, p.locality, p.city].filter(Boolean).join(', ')}</span>
                </div>
                <div className={styles.propertyMeta}>
                  <span>
                    By: <strong>{builderName || p.contactName}</strong> ({POSTED_BY_LABEL[p.postedBy] ?? p.postedBy})
                  </span>
                  <span className={styles.metaDot}>•</span>
                  <span>
                    Status: <strong className={styles.statusVal}>{propertyStatus}</strong>
                  </span>
                  {Boolean(possessionDate) && (
                    <>
                      <span className={styles.metaDot}>•</span>
                      <span>
                        Possession: <strong>{possessionDate}</strong>
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className={styles.headerRight}>
                <div className={styles.priceRow}>
                  <span className={styles.priceValue}>{formattedPrice}</span>
                </div>
                {perSqftText && (
                  <div style={{ fontSize: '13px', color: 'var(--muted)' }}>{perSqftText}</div>
                )}
                {Boolean(maintenanceCharge) && (
                  <div style={{ fontSize: '12.5px', color: 'var(--muted)' }}>
                    + Maint. ₹{maintenanceCharge}/mo
                  </div>
                )}
                {Boolean(reraNumber) && (
                  <div className={styles.reraBadge}>
                    <ShieldCheck size={14} color="#1d7a46" />
                    <span>RERA: {reraNumber}</span>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 1: OVERVIEW & SPECIFICATIONS */}
            <section id="overview" className={styles.card}>
              <h2 className={styles.cardTitle}>Project Specifications</h2>

              <div className={styles.overviewGrid}>
                <div className={styles.overviewItem}>
                  <span className={styles.itemLabel}>Property Type</span>
                  <span className={styles.itemValue}>{PROPERTY_TYPE_LABEL[p.propertyType] ?? p.propertyType}</span>
                </div>

                {Boolean(ex.buildingType) && (
                  <div className={styles.overviewItem}>
                    <span className={styles.itemLabel}>Building Type</span>
                    <span className={styles.itemValue}>{String(ex.buildingType)}</span>
                  </div>
                )}

                <div className={styles.overviewItem}>
                  <span className={styles.itemLabel}>Area</span>
                  <span className={styles.itemValue}>{p.areaSqft.toLocaleString('en-IN')} sq.ft</span>
                </div>

                {isPlot ? (
                  <>
                    {Boolean(ex.plotType) && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Plot Type</span>
                        <span className={styles.itemValue}>{String(ex.plotType)}</span>
                      </div>
                    )}
                    {Boolean(ex.plotSize) && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Plot Size</span>
                        <span className={styles.itemValue}>{String(ex.plotSize)}</span>
                      </div>
                    )}
                    {Boolean(ex.roadFacing) && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Road Facing</span>
                        <span className={styles.itemValue}>{String(ex.roadFacing)}</span>
                      </div>
                    )}
                    {Boolean(ex.plotDimension) && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Dimensions</span>
                        <span className={styles.itemValue}>
                          {String(ex.plotDimension)} {String(ex.plotDimensionUnit || 'Sq. Feet')}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {(p.bhk || ex.bedroom) && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Bedrooms</span>
                        <span className={styles.itemValue}>{p.bhk ? `${p.bhk} BHK` : String(ex.bedroom)}</span>
                      </div>
                    )}
                    {p.bathrooms && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Bathrooms</span>
                        <span className={styles.itemValue}>{p.bathrooms} Baths</span>
                      </div>
                    )}
                    {Boolean(ex.balconies) && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Balconies</span>
                        <span className={styles.itemValue}>{String(ex.balconies)}</span>
                      </div>
                    )}
                    {Boolean(ex.doorFacing) && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Door Facing</span>
                        <span className={styles.itemValue}>{String(ex.doorFacing)}</span>
                      </div>
                    )}
                    <div className={styles.overviewItem}>
                      <span className={styles.itemLabel}>Furnishing</span>
                      <span className={styles.itemValue}>{FURNISHING_LABEL[p.furnishing] ?? p.furnishing}</span>
                    </div>
                    {Boolean(ex.selectedFloor) && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Property Floor</span>
                        <span className={styles.itemValue}>
                          Floor {String(ex.selectedFloor)} {ex.totalFloors ? `of ${String(ex.totalFloors)}` : ''}
                        </span>
                      </div>
                    )}
                    {Boolean(ex.propertyAge) && (
                      <div className={styles.overviewItem}>
                        <span className={styles.itemLabel}>Property Age</span>
                        <span className={styles.itemValue}>{String(ex.propertyAge)} Years</span>
                      </div>
                    )}
                  </>
                )}

                {Boolean(ex.carpetArea) && (
                  <div className={styles.overviewItem}>
                    <span className={styles.itemLabel}>Carpet Area</span>
                    <span className={styles.itemValue}>{String(ex.carpetArea)} sq.ft</span>
                  </div>
                )}
                {Boolean(ex.projectArea) && (
                  <div className={styles.overviewItem}>
                    <span className={styles.itemLabel}>Project Area</span>
                    <span className={styles.itemValue}>{String(ex.projectArea)}</span>
                  </div>
                )}
                {Boolean(ex.totalUnits) && (
                  <div className={styles.overviewItem}>
                    <span className={styles.itemLabel}>Total Units</span>
                    <span className={styles.itemValue}>{String(ex.totalUnits)} Units</span>
                  </div>
                )}
                {Boolean(ex.towers) && (
                  <div className={styles.overviewItem}>
                    <span className={styles.itemLabel}>Towers / Blocks</span>
                    <span className={styles.itemValue}>{String(ex.towers)} Towers</span>
                  </div>
                )}
                {Boolean(ex.parkingType) && (
                  <div className={styles.overviewItem}>
                    <span className={styles.itemLabel}>Parking</span>
                    <span className={styles.itemValue}>{String(ex.parkingType)}</span>
                  </div>
                )}
                <div className={styles.overviewItem}>
                  <span className={styles.itemLabel}>Listed On</span>
                  <span className={styles.itemValue}>{formatDate(p.reviewedAt ?? p.createdAt)}</span>
                </div>
                <div className={styles.overviewItem}>
                  <span className={styles.itemLabel}>Views</span>
                  <span className={styles.itemValue}>{p.views}</span>
                </div>
                {Boolean(ex.approvals) && (
                  <div className={styles.overviewItemWide}>
                    <span className={styles.itemLabel}>Approvals</span>
                    <span className={styles.itemValue}>{String(ex.approvals)}</span>
                  </div>
                )}
              </div>

              {userHighlights.length > 0 && (
                <div style={{ marginTop: '22px', paddingTop: '18px', borderTop: '1px solid var(--border)' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '10px' }}>Property Highlights</h3>
                  <ul className={styles.highlightsList}>
                    {userHighlights.map((h, i) => (
                      <li key={i} className={styles.highlightItem}>
                        <span className={styles.bulletPoint}>•</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {p.description && (
                <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid var(--border)' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>About {p.title}</h3>
                  <p className="pre-line" style={{ color: 'var(--ink-2)', fontSize: '14.5px', lineHeight: 1.7, margin: 0 }}>
                    {p.description}
                  </p>
                </div>
              )}

              {/* Available BHK Unit Configurations */}
              {!isPlot && activeUnitConfigs.length > 0 && (
                <div className={styles.unitConfigSection}>
                  <div className={styles.unitConfigSectionHeader}>
                    <div>
                      <h3 className={styles.unitConfigTitle}>Available BHK Unit Configurations</h3>
                      <p className={styles.unitConfigSubtitle}>
                        Compare sizes, prices, and possession across{' '}
                        {activeUnitConfigs.map((c) => c.bhk).filter(Boolean).join(', ')} options.
                      </p>
                    </div>

                    {activeUnitConfigs.length > 1 && (
                      <div className={styles.bhkViewToggleWrap}>
                        <button
                          type="button"
                          className={`${styles.bhkViewToggleBtn} ${bhkViewMode === 'columns' ? styles.bhkViewToggleActive : ''}`}
                          onClick={() => setBhkViewMode('columns')}
                        >
                          Columns View
                        </button>
                        <button
                          type="button"
                          className={`${styles.bhkViewToggleBtn} ${bhkViewMode === 'table' ? styles.bhkViewToggleActive : ''}`}
                          onClick={() => setBhkViewMode('table')}
                        >
                          Comparison Table
                        </button>
                      </div>
                    )}
                  </div>

                  {bhkViewMode === 'columns' ? (
                    <div className={styles.unitConfigColumnsScrollWrap}>
                      <div
                        className={styles.unitConfigGrid}
                        style={{
                          gridTemplateColumns:
                            activeUnitConfigs.length <= 3
                              ? `repeat(${activeUnitConfigs.length}, minmax(250px, 1fr))`
                              : `repeat(${activeUnitConfigs.length}, 270px)`,
                        }}
                      >
                        {activeUnitConfigs.map((cfg, idx) => (
                          <div key={idx} className={styles.unitConfigCard}>
                            <div className={styles.unitConfigHeader}>
                              <span className={styles.unitConfigBhkBadge}>{cfg.bhk || 'Unit'}</span>
                              <span className={styles.unitConfigStatus}>{cfg.status || 'Ready to Move'}</span>
                            </div>

                            <div className={styles.unitConfigPriceRow}>
                              <span className={styles.unitConfigPrice}>{cfg.price || formattedPrice}</span>
                              <span className={styles.unitConfigPriceNote}>Estimated Price</span>
                            </div>

                            <div className={styles.unitConfigSpecsList}>
                              <div className={styles.unitConfigSpecRow}>
                                <span className={styles.unitSpecLabel}>Super Built-up Area</span>
                                <strong className={styles.unitSpecValue}>{cfg.area || `${p.areaSqft} sq.ft`}</strong>
                              </div>
                              {cfg.carpetArea && (
                                <div className={styles.unitConfigSpecRow}>
                                  <span className={styles.unitSpecLabel}>Carpet Area</span>
                                  <strong className={styles.unitSpecValue}>{cfg.carpetArea}</strong>
                                </div>
                              )}
                              <div className={styles.unitConfigSpecRow}>
                                <span className={styles.unitSpecLabel}>Bathrooms</span>
                                <strong className={styles.unitSpecValue}>{cfg.bathrooms || '2'} Baths</strong>
                              </div>
                              <div className={styles.unitConfigSpecRow}>
                                <span className={styles.unitSpecLabel}>Balconies</span>
                                <strong className={styles.unitSpecValue}>{cfg.balconies || '1'} Balcony</strong>
                              </div>
                            </div>

                            <div className={styles.unitConfigActionRow}>
                              <button
                                type="button"
                                className={styles.unitConfigCtaBtn}
                                onClick={() => handleOpenEnquiry(`${cfg.bhk || 'Unit'}${cfg.price ? ` (${cfg.price})` : ''}`)}
                              >
                                Enquire for {cfg.bhk || 'Unit'}
                              </button>
                              <a
                                href={`https://wa.me/919176663200?text=${encodeURIComponent(`Hi, I would like to know more about the ${cfg.bhk || 'unit'} (${cfg.price || formattedPrice}) at ${p.title} (${shareUrl})`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.unitConfigWaBtn}
                                title={`WhatsApp enquiry for ${cfg.bhk || 'Unit'}`}
                              >
                                <WhatsAppSvg size={16} />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className={styles.unitConfigTableWrapper}>
                      <table className={styles.unitConfigTable}>
                        <thead>
                          <tr>
                            <th>Specification</th>
                            {activeUnitConfigs.map((cfg, idx) => (
                              <th key={idx}>
                                <div className={styles.tableBhkBadge}>{cfg.bhk || 'Unit'}</div>
                                <div className={styles.tableBhkStatus}>{cfg.status || 'Available'}</div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className={styles.tableSpecLabel}>Estimated Price</td>
                            {activeUnitConfigs.map((cfg, idx) => (
                              <td key={idx}><strong>{cfg.price || formattedPrice}</strong></td>
                            ))}
                          </tr>
                          <tr>
                            <td className={styles.tableSpecLabel}>Super Built-Up Area</td>
                            {activeUnitConfigs.map((cfg, idx) => (
                              <td key={idx}>{cfg.area || `${p.areaSqft} sq.ft`}</td>
                            ))}
                          </tr>
                          <tr>
                            <td className={styles.tableSpecLabel}>Carpet Area</td>
                            {activeUnitConfigs.map((cfg, idx) => (
                              <td key={idx}>{cfg.carpetArea || '—'}</td>
                            ))}
                          </tr>
                          <tr>
                            <td className={styles.tableSpecLabel}>Bathrooms</td>
                            {activeUnitConfigs.map((cfg, idx) => (
                              <td key={idx}>{cfg.bathrooms || '2'} Baths</td>
                            ))}
                          </tr>
                          <tr>
                            <td className={styles.tableSpecLabel}>Action</td>
                            {activeUnitConfigs.map((cfg, idx) => (
                              <td key={idx}>
                                <button
                                  type="button"
                                  className={styles.tableEnquireBtn}
                                  onClick={() => handleOpenEnquiry(`${cfg.bhk || 'Unit'}${cfg.price ? ` (${cfg.price})` : ''}`)}
                                >
                                  Enquire
                                </button>
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* SECTION 2: FLOOR PLANS */}
            <section id="floor-plans" className={styles.card}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: 10 }}>
                <h2 className={styles.cardTitle} style={{ margin: 0, borderBottom: 0, paddingBottom: 0 }}>
                  {p.title} Floor Plans
                </h2>
                <div className={styles.unitPills}>
                  <span className={styles.unitPillActive}>
                    {isPlot ? String(ex.plotSize || `${p.areaSqft} sq.ft`) : p.bhk ? `${p.bhk} BHK` : 'Standard Unit'}
                  </span>
                </div>
              </div>

              <div className={styles.floorPlanBox}>
                <div className={styles.floorPlanTopRow}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>{formattedPrice}</h3>
                    <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--muted)' }}>
                      {isPlot
                        ? `${String(ex.plotType || 'Plot')} • ${p.areaSqft.toLocaleString('en-IN')} sq.ft`
                        : `${p.bhk ? `${p.bhk} BHK` : 'Residential'} • ${ex.doorFacing ? `${String(ex.doorFacing)} Facing` : 'Verified Plan'}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    className={styles.enquireSmallBtn}
                    onClick={() => handleOpenEnquiry(`Floor Plan (${p.bhk ? `${p.bhk} BHK` : PROPERTY_TYPE_LABEL[p.propertyType] ?? p.propertyType})`)}
                  >
                    Enquire Now
                  </button>
                </div>

                {floorPlans.length > 0 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginTop: '16px' }}>
                    {floorPlans.map((planUrl, idx) => (
                      <div key={idx} className={styles.blueprintCard} onClick={() => setLightboxOpen(true)}>
                        <img src={planUrl} alt={`Floor plan ${idx + 1}`} className={styles.blueprintImg} />
                        <div className={styles.blueprintMeta}>
                          <span>Floor Plan {idx + 1}</span>
                          <span style={{ fontSize: '11px', color: 'var(--red)' }}>Click to zoom</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={styles.blueprintPlaceholder}>
                    <Layers size={38} color="#7a6366" />
                    <p style={{ margin: '10px 0 4px', fontWeight: 600 }}>
                      {p.bhk ? `${p.bhk} BHK` : 'Standard'} Layout Architecture
                    </p>
                    <small style={{ color: 'var(--muted)' }}>
                      Detailed blueprint available upon enquiry with the property seller.
                    </small>
                  </div>
                )}

                {!isPlot && (
                  <div className={styles.floorRoomRow}>
                    {p.bhk && <div>🛏️ {p.bhk} BHK</div>}
                    {p.bathrooms && <div>🚿 {p.bathrooms} Bathrooms</div>}
                    {Boolean(ex.balconies) && <div>🪟 {String(ex.balconies)} Balconies</div>}
                    {Boolean(ex.doorFacing) && <div>🧭 {String(ex.doorFacing)} Facing</div>}
                  </div>
                )}
              </div>
            </section>

            {/* SECTION 3: AMENITIES */}
            <section id="amenities" className={styles.card}>
              <h2 className={styles.cardTitle}>{p.title} Amenities</h2>
              {p.amenities.length > 0 ? (
                <div className={styles.amenitiesGrid}>
                  {p.amenities.map((amenity, idx) => (
                    <div key={idx} className={styles.amenityCard}>
                      <div className={styles.amenityIconCircle}>{getAmenityIcon(amenity)}</div>
                      <span className={styles.amenityText}>{amenity}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--muted)', fontSize: '14px', margin: 0 }}>
                  Contact the seller for the complete list of verified community amenities.
                </p>
              )}
              {amenitiesText && (
                <div style={{ marginTop: '16px', padding: '14px 16px', background: 'var(--pink-50)', borderRadius: '10px', border: '1px solid var(--border)', fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  <strong style={{ display: 'block', marginBottom: '6px' }}>Amenities Overview &amp; Features:</strong>
                  {amenitiesText}
                </div>
              )}
            </section>

            {/* SECTION 4: GALLERY & WALKTHROUGH VIDEO */}
            <section id="gallery" className={styles.card}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: 10 }}>
                <h2 className={styles.cardTitle} style={{ margin: 0, borderBottom: 0, paddingBottom: 0 }}>
                  {p.title} Gallery
                </h2>
                <div className={styles.gallerySubTabs}>
                  <button
                    type="button"
                    className={`${styles.gallerySubBtn} ${galleryTab === 'photos' ? styles.gallerySubBtnActive : ''}`}
                    onClick={() => setGalleryTab('photos')}
                  >
                    Photos ({images.length})
                  </button>
                  {Boolean(propertyVideo) && (
                    <button
                      type="button"
                      className={`${styles.gallerySubBtn} ${galleryTab === 'videos' ? styles.gallerySubBtnActive : ''}`}
                      onClick={() => setGalleryTab('videos')}
                    >
                      Video Tour
                    </button>
                  )}
                  {floorPlans.length > 0 && (
                    <button
                      type="button"
                      className={`${styles.gallerySubBtn} ${galleryTab === 'plans' ? styles.gallerySubBtnActive : ''}`}
                      onClick={() => setGalleryTab('plans')}
                    >
                      Floor Plans ({floorPlans.length})
                    </button>
                  )}
                </div>
              </div>

              {galleryTab === 'photos' && (
                <div className={styles.galleryGrid}>
                  {images.map((img, idx) => (
                    <div
                      key={idx}
                      className={styles.galleryItem}
                      onClick={() => {
                        setActiveImg(idx)
                        setLightboxOpen(true)
                      }}
                    >
                      <img src={img} alt={`Property view ${idx + 1}`} />
                      {idx === 0 && <span className={styles.coverBadge}>Cover</span>}
                      {idx === 2 && images.length > 3 && (
                        <div className={styles.moreOverlay}>+{images.length - 3} More Photos</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {galleryTab === 'videos' && Boolean(propertyVideo) && (
                <div className={styles.videoPlayerWrap}>
                  {embedVideoUrl ? (
                    <iframe
                      src={embedVideoUrl}
                      title="Property Walkthrough Video"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className={styles.videoIframe}
                    />
                  ) : (
                    <div style={{ padding: '30px', textAlign: 'center', background: 'var(--pink-50)', borderRadius: '10px' }}>
                      <Film size={40} color="#b5121b" />
                      <h4 style={{ margin: '12px 0 6px' }}>Virtual Video Walkthrough Available</h4>
                      <p style={{ color: 'var(--muted)', fontSize: '13.5px', marginBottom: '14px' }}>
                        Click below to view the external video tour in a new tab.
                      </p>
                      <a
                        href={propertyVideo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.contactSellerBtn}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', width: 'auto' }}
                      >
                        Watch Video <ExternalLink size={14} />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {galleryTab === 'plans' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                  {floorPlans.map((planUrl, idx) => (
                    <div key={idx} className={styles.blueprintCard}>
                      <img src={planUrl} alt={`Floor plan ${idx + 1}`} className={styles.blueprintImg} />
                      <div className={styles.blueprintMeta}>
                        <span>Floor Plan {idx + 1}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SECTION 5: INTERACTIVE HOME LOAN CALCULATOR */}
            <section id="home-loan" className={styles.card}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: 10 }}>
                <h2 className={styles.cardTitle} style={{ margin: 0, borderBottom: 0, paddingBottom: 0 }}>
                  Home Loan EMI Calculator
                </h2>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--red-dark)', background: 'var(--pink-100)', padding: '4px 10px', borderRadius: '6px' }}>
                  Instant Estimate
                </span>
              </div>

              <div className={styles.calculatorLayout}>
                <div className={styles.calcInputs}>
                  <div className={styles.calcField}>
                    <div className={styles.calcLabelRow}>
                      <label htmlFor="loan-amount-input">Loan Amount (₹)</label>
                      <div className={styles.calcInputWrap} style={{ maxWidth: '180px' }}>
                        <span className={styles.calcInputPrefix}>₹</span>
                        <input
                          id="loan-amount-input"
                          type="number"
                          min={100000}
                          max={100000000}
                          step={50000}
                          value={loanAmount}
                          onChange={(e) => setLoanAmount(Math.max(0, Number(e.target.value)))}
                          className={styles.calcInputField}
                        />
                      </div>
                    </div>
                    <input
                      type="range"
                      min={100000}
                      max={Math.max(loanAmount * 1.5, 30000000)}
                      step={50000}
                      value={loanAmount}
                      onChange={(e) => setLoanAmount(Number(e.target.value))}
                      className={styles.calcSlider}
                    />
                    <div className={styles.sliderMinMax}>
                      <span>₹ 1 Lac</span>
                      <span>₹ 3 Cr+</span>
                    </div>
                  </div>

                  <div className={styles.calcField}>
                    <div className={styles.calcLabelRow}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <label htmlFor="loan-tenure-input">Tenure</label>
                        <div className={styles.tenureToggleGroup}>
                          <button
                            type="button"
                            className={`${styles.tenureToggleBtn} ${tenureUnit === 'years' ? styles.tenureToggleBtnActive : ''}`}
                            onClick={() => {
                              if (tenureUnit !== 'years') {
                                setTenureUnit('years')
                                setLoanTenure(Math.min(30, Math.max(1, Math.round(loanTenure / 12))))
                              }
                            }}
                          >
                            Yr
                          </button>
                          <button
                            type="button"
                            className={`${styles.tenureToggleBtn} ${tenureUnit === 'months' ? styles.tenureToggleBtnActive : ''}`}
                            onClick={() => {
                              if (tenureUnit !== 'months') {
                                setTenureUnit('months')
                                setLoanTenure(Math.min(360, Math.max(12, loanTenure * 12)))
                              }
                            }}
                          >
                            Mo
                          </button>
                        </div>
                      </div>

                      <div className={styles.calcInputWrap} style={{ maxWidth: '140px' }}>
                        <input
                          id="loan-tenure-input"
                          type="number"
                          min={tenureUnit === 'years' ? 1 : 12}
                          max={tenureUnit === 'years' ? 30 : 360}
                          step={1}
                          value={loanTenure}
                          onChange={(e) => setLoanTenure(Math.max(1, Number(e.target.value)))}
                          className={styles.calcInputField}
                        />
                        <span className={styles.calcInputPrefix} style={{ borderRight: 'none', borderLeft: '1px solid var(--border)' }}>
                          {tenureUnit === 'years' ? 'Yrs' : 'Mos'}
                        </span>
                      </div>
                    </div>

                    <input
                      type="range"
                      min={tenureUnit === 'years' ? 1 : 12}
                      max={tenureUnit === 'years' ? 30 : 360}
                      step={1}
                      value={loanTenure}
                      onChange={(e) => setLoanTenure(Number(e.target.value))}
                      className={styles.calcSlider}
                    />
                    <div className={styles.sliderMinMax}>
                      <span>{tenureUnit === 'years' ? '1 Year' : '12 Months'}</span>
                      <span>{tenureUnit === 'years' ? '30 Years' : '360 Months'}</span>
                    </div>
                  </div>

                  <div className={styles.calcField}>
                    <div className={styles.calcLabelRow}>
                      <label htmlFor="loan-rate-input">Interest Rate (% P.A.)</label>
                      <div className={styles.calcInputWrap} style={{ maxWidth: '140px' }}>
                        <input
                          id="loan-rate-input"
                          type="number"
                          min={5.0}
                          max={15.0}
                          step={0.05}
                          value={interestRate}
                          onChange={(e) => setInterestRate(Number(e.target.value))}
                          className={styles.calcInputField}
                        />
                        <span className={styles.calcInputPrefix} style={{ borderRight: 'none', borderLeft: '1px solid var(--border)' }}>
                          %
                        </span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={5.0}
                      max={15.0}
                      step={0.05}
                      value={interestRate}
                      onChange={(e) => setInterestRate(Number(e.target.value))}
                      className={styles.calcSlider}
                    />
                    <div className={styles.sliderMinMax}>
                      <span>5.0 %</span>
                      <span>15.0 %</span>
                    </div>
                  </div>
                </div>

                <div className={styles.calcResultBox}>
                  <div className={styles.iobEmiHero}>
                    <div className={styles.iobEmiLabel}>Monthly Loan EMI</div>
                    <div className={styles.iobEmiAmount}>{formatIndianCurrency(loanStats.emi)}</div>
                    <div className={styles.iobEmiTenureText}>
                      for {tenureUnit === 'years' ? `${loanTenure} Years` : `${loanTenure} Months`} @ {interestRate}% p.a.
                    </div>
                  </div>

                  <div className={styles.donutWrap}>
                    <svg width="130" height="130" viewBox="0 0 130 130">
                      <circle cx="65" cy="65" r="52" fill="transparent" stroke="#f59e0b" strokeWidth="14" />
                      <circle
                        cx="65"
                        cy="65"
                        r="52"
                        fill="transparent"
                        stroke="#b5121b"
                        strokeWidth="14"
                        strokeDasharray={2 * Math.PI * 52}
                        strokeDashoffset={2 * Math.PI * 52 * (1 - loanStats.principalRatio / 100)}
                        strokeLinecap="round"
                        transform="rotate(-90 65 65)"
                      />
                    </svg>
                    <div className={styles.donutCenterText}>
                      <span className={styles.emiFigure} style={{ fontSize: '14px', color: 'var(--red)' }}>
                        {Math.round(loanStats.principalRatio)}%
                      </span>
                      <span className={styles.emiSub} style={{ fontSize: '10px' }}>Principal</span>
                    </div>
                  </div>

                  <div className={styles.calcLegend}>
                    <div className={styles.legendRow}>
                      <span><span className={styles.dotGreen} style={{ background: '#b5121b' }} />Principal</span>
                      <strong>{formatIndianCurrency(loanAmount)}</strong>
                    </div>
                    <div className={styles.legendRow}>
                      <span><span className={styles.dotRed} style={{ background: '#f59e0b' }} />Total Interest</span>
                      <strong>{formatIndianCurrency(loanStats.totalInterest)}</strong>
                    </div>
                    <div className={`${styles.legendRow} ${styles.legendTotal}`}>
                      <span>Total Payable</span>
                      <strong>{formatIndianCurrency(loanStats.totalPayment)}</strong>
                    </div>
                  </div>

                  <button type="button" className={styles.applyLoanBtn} onClick={scrollToContact}>
                    Apply Home Loan
                  </button>
                </div>
              </div>
            </section>

            {/* SECTION 6: PAYMENT PLANS */}
            <section id="payment-plans" className={styles.card}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: 10 }}>
                <h2 className={styles.cardTitle} style={{ margin: 0, borderBottom: 0, paddingBottom: 0 }}>
                  Payment Plans
                </h2>
                <button type="button" className={styles.viewPlanBtn} onClick={() => setShowPaymentModal(true)}>
                  View Detailed Payment Plan
                </button>
              </div>

              {paymentPlanImages.length > 0 && (
                <div style={{ marginBottom: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '14px' }}>
                  {paymentPlanImages.map((planImg, idx) => (
                    <a
                      key={idx}
                      href={planImg}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'block', border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden', background: 'var(--pink-50)' }}
                    >
                      <img src={planImg} alt={`Payment Plan ${idx + 1}`} style={{ width: '100%', height: '200px', objectFit: 'contain', background: '#fff' }} />
                      <div style={{ padding: '8px 12px', fontSize: '12.5px', fontWeight: 600, color: 'var(--red)', textAlign: 'center', borderTop: '1px solid var(--border)' }}>
                        Payment Plan #{idx + 1} (Open full view)
                      </div>
                    </a>
                  ))}
                </div>
              )}

              {paymentPlanText && (
                <div className={styles.paymentPlanTextCard}>
                  <div className={styles.paymentPlanTextHeader}>
                    <FileText size={18} color="#b5121b" />
                    <span style={{ fontWeight: 700 }}>Payment Milestones &amp; Breakdown</span>
                  </div>
                  <div className={styles.paymentPlanTextBody}>{paymentPlanText}</div>
                </div>
              )}

              <div className={styles.paymentScheduleGrid}>
                <div className={styles.milestoneCard}>
                  <div className={styles.milestonePercent}>10%</div>
                  <div className={styles.milestoneLabel}>Booking Amount</div>
                  <div className={styles.milestoneDesc}>At the time of booking / reservation</div>
                </div>
                <div className={styles.milestoneCard}>
                  <div className={styles.milestonePercent}>20%</div>
                  <div className={styles.milestoneLabel}>Foundation Stage</div>
                  <div className={styles.milestoneDesc}>On execution of sale agreement &amp; groundwork</div>
                </div>
                <div className={styles.milestoneCard}>
                  <div className={styles.milestonePercent}>40%</div>
                  <div className={styles.milestoneLabel}>Superstructure</div>
                  <div className={styles.milestoneDesc}>Linked to floor slab casting completions</div>
                </div>
                <div className={styles.milestoneCard}>
                  <div className={styles.milestonePercent}>20%</div>
                  <div className={styles.milestoneLabel}>Finishing &amp; Interior</div>
                  <div className={styles.milestoneDesc}>Plastering, electrical, plumbing &amp; tiling</div>
                </div>
                <div className={styles.milestoneCard}>
                  <div className={styles.milestonePercent}>10%</div>
                  <div className={styles.milestoneLabel}>Key Handover</div>
                  <div className={styles.milestoneDesc}>On intimation of possession &amp; registration</div>
                </div>
              </div>
            </section>

            {/* SECTION 7: GETTING AROUND & LOCATION */}
            <section id="neighbourhood" className={styles.card}>
              <div className={styles.locSectionHeader}>
                <div className={styles.locTabNav}>
                  <button
                    type="button"
                    className={`${styles.locTabBtn} ${locationTab === 'radar' ? styles.locTabBtnActive : ''}`}
                    onClick={() => setLocationTab('radar')}
                  >
                    <Navigation size={15} />
                    <span>Getting around</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.locTabBtn} ${locationTab === 'map' ? styles.locTabBtnActive : ''}`}
                    onClick={() => setLocationTab('map')}
                  >
                    <MapIcon size={15} />
                    <span>Map</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.locTabBtn} ${locationTab === 'places' ? styles.locTabBtnActive : ''}`}
                    onClick={() => setLocationTab('places')}
                  >
                    <List size={15} />
                    <span>All places</span>
                  </button>
                </div>
              </div>

              {locationTab === 'radar' && (
                <div className={styles.gettingAroundGrid}>
                  <div className={styles.radarBox}>
                    <div className={styles.radarStage}>
                      <div className={`${styles.radarRing} ${styles.ringOuter}`}>
                        <span className={styles.ringPill}>within 25 km</span>
                      </div>
                      <div className={`${styles.radarRing} ${styles.ringMiddle}`}>
                        <span className={styles.ringPill}>within 2 km</span>
                      </div>
                      <div className={`${styles.radarRing} ${styles.ringInner}`}>
                        <span className={styles.ringPill}>within 1 km</span>
                      </div>

                      <div className={styles.radarCenterPin}>
                        <div className={styles.radarPinIconWrap}>
                          <MapPin size={20} color="#ffffff" />
                        </div>
                        <span className={styles.radarPinTitleBadge} title={p.title}>{p.title}</span>
                      </div>

                      <svg className={styles.radarSvgOverlay} viewBox="0 0 520 360" preserveAspectRatio="none">
                        <line x1="140" y1="50" x2="205" y2="125" stroke="#f3b7be" strokeWidth="1.2" strokeDasharray="3 3" />
                        <circle cx="205" cy="125" r="4" fill="#b5121b" />
                        <line x1="380" y1="50" x2="315" y2="125" stroke="#f3b7be" strokeWidth="1.2" strokeDasharray="3 3" />
                        <circle cx="315" cy="125" r="4" fill="#b5121b" />
                        <line x1="135" y1="180" x2="195" y2="180" stroke="#f3b7be" strokeWidth="1.2" strokeDasharray="3 3" />
                        <circle cx="195" cy="180" r="4" fill="#b5121b" />
                        <line x1="385" y1="180" x2="325" y2="180" stroke="#f3b7be" strokeWidth="1.2" strokeDasharray="3 3" />
                        <circle cx="325" cy="180" r="4" fill="#b5121b" />
                        <line x1="140" y1="310" x2="195" y2="255" stroke="#f3b7be" strokeWidth="1.2" strokeDasharray="3 3" />
                        <circle cx="195" cy="255" r="4" fill="#b5121b" />
                        <line x1="380" y1="310" x2="325" y2="255" stroke="#f3b7be" strokeWidth="1.2" strokeDasharray="3 3" />
                        <circle cx="325" cy="255" r="4" fill="#b5121b" />
                      </svg>

                      {nearbyData.slice(0, 6).map((place, idx) => (
                        <div key={idx} className={`${styles.radarCard} ${styles[CARD_POSITIONS[idx] || 'cardTopLeft']}`}>
                          <div className={styles.radarCardIconBox}>
                            {renderNearbyIcon(place.icon, place.category)}
                          </div>
                          <div className={styles.radarCardInfo}>
                            <span className={styles.radarCardName}>{place.name}</span>
                            <span className={styles.radarCardCat}>{place.category}</span>
                            <span className={styles.radarCardDist}>{place.distance}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className={styles.radarBottomNote}>
                      <Info size={13} color="#b5121b" />
                      <span>Approximate distances from {p.locality}, {p.city}</span>
                    </div>
                  </div>

                  <div className={styles.essentialsBox}>
                    <h3 className={styles.essentialsTitle}>Nearby essentials</h3>
                    <p className={styles.essentialsSub}>Key landmarks around {p.locality}</p>

                    <div className={styles.essentialList}>
                      {nearbyData.map((place, idx) => (
                        <div key={idx} className={styles.essentialRow}>
                          <div className={styles.essentialLeft}>
                            <div className={styles.essentialAvatar}>
                              {renderNearbyIcon(place.icon, place.category)}
                            </div>
                            <div className={styles.essentialMeta}>
                              <span className={styles.essentialName}>{place.name}</span>
                              <span className={styles.essentialCat}>{place.category}</span>
                            </div>
                          </div>
                          <span className={styles.essentialDist}>{place.distance}</span>
                        </div>
                      ))}
                    </div>

                    <div className={styles.essentialsFootnote}>Approximate distances for reference.</div>

                    <button type="button" className={styles.viewNearbyBtn} onClick={() => setLocationTab('places')}>
                      <span>View all nearby places</span>
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              )}

              {locationTab === 'map' && <SinglePropertyMap property={p} />}

              {locationTab === 'places' && (
                <div className={styles.allPlacesContainer}>
                  <div className={styles.allPlacesFilterRow}>
                    {[
                      { id: 'all', label: 'All Places' },
                      { id: 'commute', label: 'Commute' },
                      { id: 'healthcare', label: 'Healthcare' },
                      { id: 'education', label: 'Education' },
                      { id: 'shopping', label: 'Shopping' },
                      { id: 'food', label: 'Food & Dining' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`${styles.allPlacesFilterBtn} ${allPlacesCategory === cat.id ? styles.allPlacesFilterBtnActive : ''}`}
                        onClick={() => setAllPlacesCategory(cat.id)}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className={styles.allPlacesGrid}>
                    {(allPlacesCategory === 'all'
                      ? Object.values(neighbourhoodPoints).flat()
                      : neighbourhoodPoints[allPlacesCategory] || []
                    ).map((pt, i) => (
                      <div key={i} className={styles.allPlaceCard}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className={styles.essentialAvatar} style={{ width: 32, height: 32 }}>
                            <MapPin size={15} />
                          </div>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 700 }}>{pt.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--muted)' }}>Verified Landmark</div>
                          </div>
                        </div>
                        <span className={styles.essentialDist}>{pt.dist}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* SECTION 8: BROCHURE */}
            <section id="brochure" className={styles.card}>
              <h2 className={styles.cardTitle}>Project Brochure</h2>
              <div className={styles.brochureCard}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 240 }}>
                  <div className={styles.pdfIconWrap}>
                    <FileText size={26} color="#b5121b" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>{p.title} Official Brochure</h3>
                    <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--muted)' }}>
                      Request the master plan, unit layouts, pricing &amp; payment schedule sent directly to your WhatsApp.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      const waText = encodeURIComponent(
                        `Hi MadrasVeedu, I would like to receive the official brochure and price sheet for ${p.title} (${shareUrl})`,
                      )
                      window.open(`https://wa.me/919176663200?text=${waText}`, '_blank', 'noopener,noreferrer')
                    }}
                    style={{
                      background: '#25d366',
                      color: '#fff',
                      border: 'none',
                      padding: '11px 20px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '14px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 12px rgba(37, 211, 102, 0.25)',
                    }}
                  >
                    <MessageCircle size={18} />
                    <span>Request Brochure on WhatsApp</span>
                  </button>
                </div>
              </div>
            </section>

            {/* SECTION 9: ABOUT BUILDER / SELLER */}
            <section id="builder" className={styles.card}>
              <h2 className={styles.cardTitle}>About {builderName || p.contactName}</h2>
              <div
                className={styles.builderProfileCard}
                onClick={() => {
                  if (builderName) navigate(`/properties?q=${encodeURIComponent(builderName)}`)
                }}
                style={{ cursor: builderName ? 'pointer' : 'default' }}
              >
                <div className={styles.builderAvatar}>
                  {(builderName || p.contactName || 'M')[0]?.toUpperCase()}
                </div>
                <div className={styles.builderInfo}>
                  <div className={styles.builderNameBadgeRow}>
                    <h3 className={styles.builderName}>{builderName || p.contactName}</h3>
                    <span className={styles.builderRole}>
                      Verified {POSTED_BY_LABEL[p.postedBy] ?? 'Partner'}
                    </span>
                  </div>

                  {p.contactPhone && (
                    <p className={styles.builderPhone}>
                      <Phone size={14} /> {p.contactPhone}
                    </p>
                  )}

                  {builderName && (
                    <div className={styles.builderExploreLink}>
                      <span>Explore all properties by <strong>{builderName}</strong></span>
                      <ArrowRight size={14} />
                    </div>
                  )}
                </div>
              </div>

              {similarProperties.length > 0 && (
                <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px' }}>
                    Similar Properties Nearby
                  </h3>
                  <div className={styles.moreProjectsGrid}>
                    {similarProperties.slice(0, 3).map((item) => (
                      <div key={item.id} className={styles.miniProjectCard}>
                        <div className={styles.miniCardImgWrap}>
                          <img
                            src={item.images[0] || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80'}
                            alt={item.title}
                          />
                          <span className={styles.miniCardBadge}>
                            {item.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                          </span>
                        </div>
                        <div className={styles.miniCardBody}>
                          <h4 className={styles.miniCardTitle}>{item.title}</h4>
                          <p className={styles.miniCardLoc}>
                            <MapPin size={13} /> {item.locality}, {item.city}
                          </p>
                          <div className={styles.miniCardPriceRow}>
                            <strong>{formatPrice(item.price, item.listingType)}</strong>
                            <Link to={`/property/${item.id}`} className={styles.viewDetailsBtn}>
                              View Details
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* SECTION 10: FAQ */}
            <section id="faq" className={styles.card}>
              <h2 className={styles.cardTitle}>Frequently Asked Questions</h2>
              <div className={styles.faqList}>
                {faqs.map((f, idx) => (
                  <div key={idx} className={styles.faqItem}>
                    <button
                      type="button"
                      className={styles.faqQuestion}
                      onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                    >
                      <span>{f.q}</span>
                      {openFaq === idx ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                    {openFaq === idx && (
                      <div className={styles.faqAnswer}>
                        <p>{f.a}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </main>

          {/* RIGHT SIDEBAR: STICKY CALLBACK CARD */}
          <aside className={styles.leftSidebarCol}>
            <div id="callbackCard" className={styles.interestCard}>
              <h3 className={styles.interestTitle}>
                Want to know more about <span style={{ color: 'var(--red)' }}>{p.title}</span>?
              </h3>
              <p className={styles.interestSub}>
                Contact {p.contactName} ({POSTED_BY_LABEL[p.postedBy] ?? 'Owner'})
              </p>

              {p.contactPhone ? (
                <a
                  href={`tel:${p.contactPhone}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 12, fontSize: '14px' }}
                >
                  <Phone size={14} /> {p.contactPhone}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={openLoginModal}
                  style={{
                    background: 'none',
                    border: 0,
                    padding: 0,
                    color: 'var(--red)',
                    fontWeight: 600,
                    fontSize: '12.5px',
                    marginBottom: 12,
                    cursor: 'pointer',
                    textAlign: 'left',
                    textDecoration: 'underline',
                  }}
                >
                  Log in to view direct phone number
                </button>
              )}

              {!p.isOwner &&
                (submitted ? (
                  <div className={styles.successBox}>
                    <CheckCircle size={36} color="#1d7a46" />
                    <h4>Callback Requested!</h4>
                    <p>Our property representative will get in touch with you shortly.</p>
                    <button type="button" className={styles.resetBtn} onClick={() => setSubmitted(false)}>
                      Request Another
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className={styles.callbackForm}>
                    {errorMsg && <div className={styles.errorAlert}>{errorMsg}</div>}

                    <div className={styles.inputGroup}>
                      <input
                        type="text"
                        className={styles.textInput}
                        placeholder="Enter your name"
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                      />
                    </div>

                    <div className={styles.inputGroup}>
                      <input
                        type="tel"
                        className={styles.textInput}
                        placeholder="Enter your mobile number"
                        value={leadPhone}
                        onChange={(e) => setLeadPhone(e.target.value)}
                        required
                      />
                    </div>

                    <div className={styles.inputGroup}>
                      <input
                        type="email"
                        className={styles.textInput}
                        placeholder="Email (optional)"
                        value={leadEmail}
                        onChange={(e) => setLeadEmail(e.target.value)}
                      />
                    </div>

                    <button type="submit" disabled={sending} className={styles.contactSellerBtn}>
                      {sending ? 'Requesting...' : 'Schedule My Callback'}
                    </button>

                    <div className={styles.guaranteeList}>
                      <div className={styles.guaranteeRow}>
                        <Check size={14} color="#1d7a46" />
                        <span>Assured Callback at your convenience</span>
                      </div>
                      <div className={styles.guaranteeRow}>
                        <Check size={14} color="#1d7a46" />
                        <span>MadrasVeedu Admin-Verified Listing</span>
                      </div>
                    </div>

                    <a
                      href={`https://wa.me/919176663200?text=${encodeURIComponent(`Hi, I would like to know more about ${p.title} (${shareUrl})`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.whatsappHelpdeskBtn}
                    >
                      <MessageCircle size={18} color="#16a34a" />
                      <div>
                        <strong style={{ fontSize: '13px', display: 'block' }}>+91 9176663200</strong>
                        <span style={{ fontSize: '11px', color: 'var(--muted)' }}>Contact Helpdesk (WhatsApp)</span>
                      </div>
                    </a>
                  </form>
                ))}
            </div>

            <div className={styles.shareCard}>
              <h4 className={styles.shareTitle}>Share This Property</h4>
              <div className={styles.socialRow}>
                <a href={shareLinks.whatsapp} target="_blank" rel="noopener noreferrer" className={`${styles.socialBtn} ${styles.socialWhatsapp}`} title="Share on WhatsApp">
                  <WhatsAppSvg size={18} />
                </a>
                <a href={shareLinks.twitter} target="_blank" rel="noopener noreferrer" className={`${styles.socialBtn} ${styles.socialTwitter}`} title="Share on X">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a href={shareLinks.facebook} target="_blank" rel="noopener noreferrer" className={`${styles.socialBtn} ${styles.socialFacebook}`} title="Share on Facebook">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
                <a href={shareLinks.linkedin} target="_blank" rel="noopener noreferrer" className={`${styles.socialBtn} ${styles.socialLinkedin}`} title="Share on LinkedIn">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                </a>
                <a href={shareLinks.gmail} className={`${styles.socialBtn} ${styles.socialGmail}`} title="Share via Email">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
                    <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 010 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" />
                  </svg>
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* DETAILED PAYMENT PLAN MODAL */}
      {showPaymentModal && (
        <div className={styles.modalOverlay} onClick={() => setShowPaymentModal(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3>Detailed Milestone Payment Plan</h3>
              <button type="button" onClick={() => setShowPaymentModal(false)} className={styles.modalCloseBtn}>
                <X size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              {paymentPlanText && (
                <div style={{ marginBottom: '18px', padding: '14px 16px', background: 'var(--pink-50)', borderRadius: '8px', border: '1px solid var(--border)', whiteSpace: 'pre-line', fontSize: '14px', lineHeight: 1.65 }}>
                  <strong style={{ display: 'block', marginBottom: '6px' }}>Milestone Terms &amp; Schedule:</strong>
                  {paymentPlanText}
                </div>
              )}
              <table className={styles.paymentTable}>
                <thead>
                  <tr>
                    <th>Milestone Stage</th>
                    <th>Percent</th>
                    <th>Approx. Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>On Booking Token</td><td>10%</td><td>{formatIndianCurrency(p.price * 0.1)}</td></tr>
                  <tr><td>Sale Agreement &amp; Foundation</td><td>20%</td><td>{formatIndianCurrency(p.price * 0.2)}</td></tr>
                  <tr><td>Structure &amp; Slabs Completion</td><td>40%</td><td>{formatIndianCurrency(p.price * 0.4)}</td></tr>
                  <tr><td>Flooring &amp; Internal Finishing</td><td>20%</td><td>{formatIndianCurrency(p.price * 0.2)}</td></tr>
                  <tr><td>Possession &amp; Key Handover</td><td>10%</td><td>{formatIndianCurrency(p.price * 0.1)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* UNIT / FLOOR PLAN ENQUIRY MODAL */}
      {enquiryModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setEnquiryModalOpen(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3>Enquire: {enquiryUnitTitle || p.title}</h3>
              <button type="button" onClick={() => setEnquiryModalOpen(false)} className={styles.modalCloseBtn}>
                <X size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              {modalSent ? (
                <div className={styles.successBox}>
                  <CheckCircle size={36} color="#1d7a46" />
                  <h4>Enquiry Sent!</h4>
                  <p>{modalSent}</p>
                  <button type="button" className={styles.resetBtn} onClick={() => setEnquiryModalOpen(false)}>
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleModalSubmit} className={styles.callbackForm}>
                  {modalError && <div className={styles.errorAlert}>{modalError}</div>}
                  <input
                    type="text"
                    className={styles.textInput}
                    placeholder="Your name"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                  />
                  <input
                    type="tel"
                    className={styles.textInput}
                    placeholder="Phone number"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    required
                  />
                  <input
                    type="email"
                    className={styles.textInput}
                    placeholder="Email (optional)"
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                  />
                  <textarea
                    rows={3}
                    value={modalMessage}
                    onChange={(e) => setModalMessage(e.target.value)}
                  />
                  <button type="submit" disabled={modalSending} className={styles.contactSellerBtn}>
                    {modalSending ? 'Sending...' : 'Send Enquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX MODAL */}
      {lightboxOpen && images[activeImg] && (
        <div className={styles.lightboxOverlay} onClick={() => setLightboxOpen(false)}>
          <div className={styles.lightboxContent} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.lightboxCloseBtn} onClick={() => setLightboxOpen(false)}>
              <X size={20} />
            </button>
            <img src={images[activeImg]} alt={p.title} className={styles.lightboxImg} />
            <div className={styles.lightboxBottomStrip}>
              {images.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt=""
                  className={`${styles.lightboxThumb} ${i === activeImg ? styles.lightboxThumbActive : ''}`}
                  onClick={() => setActiveImg(i)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
