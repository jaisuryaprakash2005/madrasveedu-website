import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { AMENITIES, CHENNAI_LOCALITIES, COMMERCIAL, PROPERTY_TYPES } from '../lib/constants'
import { formatPrice } from '../lib/format'
import type { Property } from '../lib/types'
import { MapPicker, type MapPickedLocation } from '../components/PropertyMap'
import UnsavedChangesDialog from '../components/UnsavedChangesDialog'

const MAX_IMAGES = 20
const MIN_IMAGES = 3
const BUILDING_TYPES = ['Residential', 'Commercial']
const LISTING_SUBTYPES = ['Sell', 'Rent', 'Lease', 'PG'] as const
const BEDROOMS = ['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5 BHK']
const BATHROOMS = ['1', '2', '3', '4', '5']
const BALCONIES = ['0', '1', '2', '3', '4', '5']
const DIRECTIONS = ['East', 'West', 'North', 'South']
const PROPERTY_STATUS = ['Ready to Move', 'Under Construction']
const PLOT_TYPES = ['Independent Plot', 'Layout', 'Gated Community']
const PLOT_SIZES = ['30×40', '30×50', '30×60', '60×90', 'Other']
const DIM_UNITS = ['Sq. Feet', 'Super Built Up Area', 'Built Up Area', 'Carpet Area']
const PARKING_TYPES = ['Covered Parking', 'Open Parking', 'Multi-Storey Parking', 'Basement Parking', 'Stilt Parking', 'No Parking']

interface UnitConfig {
  bhk: string
  area: string
  carpetArea: string
  price: string
  bathrooms: string
  balconies: string
  status: string
}

interface FormState {
  // Step 1
  buildingType: string
  listingType: 'sale' | 'rent'
  listingSubType: string
  postedBy: 'owner' | 'agent' | 'builder'
  builderName: string
  ownerEmail: string
  contactPhone: string
  propertyType: string
  title: string
  propertyAge: string
  propertyStatus: string
  city: string
  locality: string
  address: string
  postalCode: string
  // Step 2 (Plot)
  plotType: string
  plotSize: string
  customPlotSize: string
  roadFacing: string
  plotAge: string
  plotDimension: string
  plotDimensionUnit: string
  // Step 2 (Non-plot)
  bedroom: string
  bathrooms: string
  balconies: string
  doorFacing: string
  furnishing: string
  totalProjectFloors: string
  possessionDate: string
  areaSqft: string
  carpetArea: string
  projectArea: string
  totalUnits: string
  towers: string
  noOfLifts: string
  parkingType: string
  unitConfigurations: UnitConfig[]
  amenities: string[]
  amenitiesText: string
  // Step 3
  totalFloors: string
  selectedFloor: string
  priceAmount: string
  priceUnit: 'Lac' | 'Cr' | 'Rs'
  maintenanceCharge: string
  pricePerSqft: string
  launchDate: string
  reraNumber: string
  approvals: string
  propertyHighlights: string
  description: string
  // Step 4
  paymentPlanText: string
  propertyVideo: string
  // Step 5
  contactName: string
}

const empty: FormState = {
  buildingType: 'Residential',
  listingType: 'sale',
  listingSubType: 'Sell',
  postedBy: 'owner',
  builderName: '',
  ownerEmail: '',
  contactPhone: '',
  propertyType: 'apartment',
  title: '',
  propertyAge: '',
  propertyStatus: 'Ready to Move',
  city: 'Chennai',
  locality: '',
  address: '',
  postalCode: '',
  plotType: 'Independent Plot',
  plotSize: '30×40',
  customPlotSize: '',
  roadFacing: 'East',
  plotAge: '',
  plotDimension: '',
  plotDimensionUnit: 'Sq. Feet',
  bedroom: '2 BHK',
  bathrooms: '2',
  balconies: '1',
  doorFacing: 'East',
  furnishing: 'unfurnished',
  totalProjectFloors: '',
  possessionDate: '',
  areaSqft: '',
  carpetArea: '',
  projectArea: '',
  totalUnits: '',
  towers: '',
  noOfLifts: '',
  parkingType: '',
  unitConfigurations: [],
  amenities: [],
  amenitiesText: '',
  totalFloors: '',
  selectedFloor: '',
  priceAmount: '',
  priceUnit: 'Lac',
  maintenanceCharge: '',
  pricePerSqft: '',
  launchDate: '',
  reraNumber: '',
  approvals: '',
  propertyHighlights: '',
  description: '',
  paymentPlanText: '',
  propertyVideo: '',
  contactName: '',
}

function toRupees(amountStr: string, unit: 'Lac' | 'Cr' | 'Rs'): number {
  const num = Number(amountStr)
  if (!(num > 0)) return 0
  if (unit === 'Lac') return Math.round(num * 100_000)
  if (unit === 'Cr') return Math.round(num * 10_000_000)
  return Math.round(num)
}

function fromRupees(price: number): { priceAmount: string; priceUnit: 'Lac' | 'Cr' | 'Rs' } {
  if (price >= 10_000_000 && price % 100_000 === 0) return { priceAmount: String(price / 10_000_000), priceUnit: 'Cr' }
  if (price >= 100_000 && price % 1_000 === 0) return { priceAmount: String(price / 100_000), priceUnit: 'Lac' }
  return { priceAmount: String(price), priceUnit: 'Rs' }
}

export default function PostProperty() {
  const { id } = useParams()
  const editing = !!id
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState<FormState>(empty)
  const [existingImages, setExistingImages] = useState<string[]>([])
  const [files, setFiles] = useState<File[]>([])
  const [customAmenity, setCustomAmenity] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState<{ id: number; message: string } | null>(null)
  const [loadingEdit, setLoadingEdit] = useState(editing)
  const [showMapPicker, setShowMapPicker] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [showExitDialog, setShowExitDialog] = useState(false)
  const [pendingExitTarget, setPendingExitTarget] = useState<string | null>(null)
  const hasPushedState = useRef(false)

  const attemptExit = (target?: string) => {
    if (isDirty && !done) {
      setPendingExitTarget(target ?? null)
      setShowExitDialog(true)
    } else {
      if (target) navigate(target)
      else navigate(-1)
    }
  }

  const confirmExit = () => {
    setIsDirty(false)
    setShowExitDialog(false)
    if (pendingExitTarget) {
      navigate(pendingExitTarget)
    } else {
      if (hasPushedState.current) {
        hasPushedState.current = false
        window.history.go(-2)
      } else {
        navigate(-1)
      }
    }
  }

  const keepEditing = () => {
    setShowExitDialog(false)
    setPendingExitTarget(null)
    if (!hasPushedState.current) {
      window.history.pushState({ postPropertyStay: true }, '')
      hasPushedState.current = true
    }
  }

  useEffect(() => {
    if (!isDirty || done || submitting) return

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)

    if (!hasPushedState.current) {
      window.history.pushState({ postPropertyStay: true }, '')
      hasPushedState.current = true
    }

    const handlePopState = () => {
      hasPushedState.current = false
      setShowExitDialog(true)
    }

    window.addEventListener('popstate', handlePopState)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      window.removeEventListener('popstate', handlePopState)
    }
  }, [isDirty, done, submitting])

  useEffect(() => {
    if (!editing) {
      setForm((f) => ({
        ...f,
        contactName: f.contactName || user?.name || '',
        contactPhone: f.contactPhone || user?.phone || '',
        ownerEmail: f.ownerEmail || user?.email || '',
      }))
      return
    }
    api<{ property: Property }>(`/my/properties/${id}`)
      .then(({ property: p }) => {
        const ex = (p.extraDetails ?? {}) as Record<string, unknown>
        const parsed = fromRupees(p.price)
        setForm({
          ...empty,
          buildingType: String(ex.buildingType || (COMMERCIAL.includes(p.propertyType) ? 'Commercial' : 'Residential')),
          listingType: p.listingType,
          listingSubType: String(ex.listingSubType || (p.listingType === 'rent' ? 'Rent' : 'Sell')),
          postedBy: p.postedBy as FormState['postedBy'],
          builderName: String(ex.builderName || ''),
          ownerEmail: String(ex.ownerEmail || ''),
          contactPhone: p.contactPhone ?? '',
          propertyType: p.propertyType,
          title: p.title,
          propertyAge: String(ex.propertyAge || ''),
          propertyStatus: String(ex.propertyStatus || 'Ready to Move'),
          city: p.city || 'Chennai',
          locality: p.locality,
          address: p.address,
          postalCode: String(ex.postalCode || ''),
          plotType: String(ex.plotType || 'Independent Plot'),
          plotSize: String(ex.plotSize || '30×40'),
          customPlotSize: String(ex.customPlotSize || ''),
          roadFacing: String(ex.roadFacing || 'East'),
          plotAge: String(ex.plotAge || ''),
          plotDimension: String(ex.plotDimension || ''),
          plotDimensionUnit: String(ex.plotDimensionUnit || 'Sq. Feet'),
          bedroom: String(ex.bedroom || (p.bhk ? `${p.bhk} BHK` : '2 BHK')),
          bathrooms: p.bathrooms ? String(p.bathrooms) : '2',
          balconies: String(ex.balconies || '1'),
          doorFacing: String(ex.doorFacing || 'East'),
          furnishing: p.furnishing,
          totalProjectFloors: String(ex.totalProjectFloors || ''),
          possessionDate: String(ex.possessionDate || ''),
          areaSqft: String(p.areaSqft),
          carpetArea: String(ex.carpetArea || ''),
          projectArea: String(ex.projectArea || ''),
          totalUnits: String(ex.totalUnits || ''),
          towers: String(ex.towers || ''),
          noOfLifts: String(ex.noOfLifts || ''),
          parkingType: String(ex.parkingType || ''),
          unitConfigurations: Array.isArray(ex.unitConfigurations) ? (ex.unitConfigurations as UnitConfig[]) : [],
          amenities: p.amenities,
          amenitiesText: String(ex.amenitiesText || ''),
          totalFloors: String(ex.totalFloors || ''),
          selectedFloor: String(ex.selectedFloor || ''),
          priceAmount: parsed.priceAmount,
          priceUnit: parsed.priceUnit,
          maintenanceCharge: String(ex.maintenanceCharge || ''),
          pricePerSqft: String(ex.pricePerSqft || ''),
          launchDate: String(ex.launchDate || ''),
          reraNumber: String(ex.reraNumber || ''),
          approvals: String(ex.approvals || ''),
          propertyHighlights: String(ex.propertyHighlights || ''),
          description: p.description,
          paymentPlanText: String(ex.paymentPlanText || ''),
          propertyVideo: String(ex.propertyVideo || ''),
          contactName: p.contactName,
        })
        setExistingImages(p.images)
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoadingEdit(false))
  }, [editing, id, user])

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews])

  const isPlot       = form.propertyType === 'plot'
  const isCommercial = COMMERCIAL.includes(form.propertyType)
  const isForSale    = form.listingType === 'sale'
  // Derived visibility flags
  const showBedrooms       = !isPlot && !isCommercial
  const showBathrooms      = !isPlot
  const showBalconies      = !isPlot && !isCommercial
  const showFurnishing     = !isPlot && !isCommercial
  const showFloors         = !isPlot
  const showCarpetArea     = !isPlot
  const showMaintenance    = !isPlot
  const showPricePerSqft   = isPlot
  const showLaunchDate     = isForSale
  const showReraApprovals  = isForSale
  const showPaymentPlan    = isForSale && !isPlot
  const showParking        = !isPlot
  const showProjectDetails = !isPlot && !isCommercial   // lifts/towers/units/project area
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setIsDirty(true)
    setForm((f) => ({ ...f, [key]: value }))
  }
  const totalImages = existingImages.length + files.length
  const computedPrice = toRupees(form.priceAmount, form.priceUnit)

  function addFiles(list: FileList | null) {
    if (!list) return
    setIsDirty(true)
    const picked = Array.from(list).filter((f) => f.type.startsWith('image/'))
    const tooBig = picked.find((f) => f.size > 5 * 1024 * 1024)
    if (tooBig) setError(`${tooBig.name} is larger than 5 MB`)
    const ok = picked.filter((f) => f.size <= 5 * 1024 * 1024)
    setFiles((prev) => [...prev, ...ok].slice(0, MAX_IMAGES - existingImages.length))
  }

  function addCustomAmenity() {
    const val = customAmenity.trim()
    if (!val) return
    if (!form.amenities.includes(val)) set('amenities', [...form.amenities, val])
    setCustomAmenity('')
  }

  function validate(): string | null {
    if (form.postedBy === 'builder' && !form.builderName.trim()) return 'Builder / Developer Name is required.'
    if (form.title.trim().length < 5) return 'Property Name must be at least 5 characters.'
    if (!form.city.trim()) return 'City is required.'
    if (!form.locality.trim()) return 'Locality is required.'
    if (!form.address.trim()) return 'Full Address is required.'
    if (form.postalCode && !/^\d{6}$/.test(form.postalCode)) return 'Postal Code must be 6 digits.'
    if (form.ownerEmail && !/^\S+@\S+\.\S+$/.test(form.ownerEmail)) return 'Enter a valid Email Address.'
    if (!/^\d{10}$/.test(form.contactPhone.replace(/\D/g, ''))) return 'Phone Number must be 10 digits.'
    if (!(Number(form.areaSqft) > 0)) return isPlot ? 'Plot Area (sq.ft) is required.' : 'Super Built-Up Area (sq.ft) is required.'
    if (!(computedPrice > 0)) return 'Enter an Expected Price greater than 0.'
    if (totalImages < MIN_IMAGES) return `Add at least ${MIN_IMAGES} Property Images (${totalImages} of ${MIN_IMAGES} added).`

    if (isPlot) {
      if (!form.plotType) return 'Plot Type is required.'
      if (!form.plotSize) return 'Plot Size is required.'
      if (form.plotSize === 'Other' && !form.customPlotSize.trim()) return 'Custom Plot Size is required.'
      if (!form.roadFacing) return 'Road Facing direction is required.'
      if (!form.plotAge) return 'Plot Age is required.'
      if (!form.plotDimension.trim()) return 'Plot Dimensions are required.'
    }
    return null
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const msg = validate()
    if (msg) return setError(msg)

    setSubmitting(true)
    const bhkNum = form.bedroom === '1 RK' ? '1' : form.bedroom.replace(/\D/g, '')
    const extraDetails = {
      buildingType: form.buildingType,
      listingSubType: form.listingSubType,
      builderName: form.postedBy === 'builder' ? form.builderName.trim() : '',
      ownerEmail: form.ownerEmail.trim(),
      propertyAge: isPlot ? '' : form.propertyAge,
      propertyStatus: form.propertyStatus,
      postalCode: form.postalCode,
      ...(isPlot
        ? {
            plotType: form.plotType,
            plotSize: form.plotSize === 'Other' && form.customPlotSize.trim() ? form.customPlotSize.trim() : form.plotSize,
            customPlotSize: form.customPlotSize,
            roadFacing: form.roadFacing,
            plotAge: form.plotAge,
            plotDimension: form.plotDimension,
            plotDimensionUnit: form.plotDimensionUnit,
          }
        : {
            bedroom: form.bedroom,
            balconies: form.balconies,
            doorFacing: form.doorFacing,
            totalProjectFloors: form.totalProjectFloors,
            possessionDate: form.possessionDate,
            superBuiltUpArea: form.areaSqft,
            carpetArea: form.carpetArea,
            projectArea: form.projectArea,
            totalUnits: form.totalUnits,
            towers: form.towers,
            noOfLifts: form.noOfLifts,
            parkingType: form.parkingType,
            unitConfigurations: form.unitConfigurations,
            amenitiesText: form.amenitiesText,
            totalFloors: form.totalFloors,
            selectedFloor: form.selectedFloor,
          }),
      priceAmount: form.priceAmount,
      priceUnit: form.priceUnit,
      maintenanceCharge: form.maintenanceCharge,
      pricePerSqft: form.pricePerSqft,
      launchDate: form.launchDate,
      reraNumber: form.reraNumber,
      approvals: form.approvals,
      propertyHighlights: form.propertyHighlights,
      paymentPlanText: form.paymentPlanText,
      propertyVideo: form.propertyVideo,
    }

    const body = new FormData()
    const payload: Record<string, string> = {
      title: form.title.trim(),
      description: form.description.trim(),
      listingType: form.listingType,
      propertyType: form.propertyType,
      bhk: isPlot || isCommercial ? '' : bhkNum,
      bathrooms: isPlot ? '' : form.bathrooms,
      areaSqft: String(Math.round(Number(form.areaSqft))),
      price: String(computedPrice),
      locality: form.locality.trim(),
      city: form.city.trim() || 'Chennai',
      address: form.address.trim(),
      furnishing: isPlot ? 'unfurnished' : form.furnishing,
      amenities: JSON.stringify(isPlot ? [] : form.amenities),
      contactName: form.contactName.trim(),
      contactPhone: form.contactPhone.trim(),
      postedBy: form.postedBy,
      extraDetails: JSON.stringify(extraDetails),
    }
    for (const [k, v] of Object.entries(payload)) body.append(k, v)
    if (editing) body.append('keepImages', JSON.stringify(existingImages))
    files.forEach((f) => body.append('images', f))

    try {
      const r = await api<{ property: Property; message: string }>(editing ? `/my/properties/${id}` : '/properties', {
        method: editing ? 'PUT' : 'POST',
        body,
      })
      setDone({ id: r.property.id, message: r.message })
      setIsDirty(false)
      hasPushedState.current = false
      window.scrollTo(0, 0)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the property')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className="post-page-shell">
        <div className="post-topbar">
          <Link to="/" className="post-topbar-logo" aria-label="MadrasVeedu home">
            <span className="post-topbar-brand">MadrasVeedu</span>
          </Link>
        </div>
        <div className="container narrow page-pad">
        <div className="panel success-panel">
          <div className="success-icon">⏳</div>
          <h1>{editing ? 'Changes submitted' : 'Property submitted!'}</h1>
          <p>{done.message}</p>
          <p className="muted">You can track the approval status any time under <strong>My Listings</strong>.</p>
          <div className="btn-row center">
            <Link to="/my-listings" className="btn btn-primary">Go to My Listings</Link>
            <Link to={`/property/${done.id}`} className="btn btn-ghost">Preview listing</Link>
            {!editing && (
              <button className="btn btn-ghost" onClick={() => { setDone(null); setForm({ ...empty, contactName: form.contactName, contactPhone: form.contactPhone, ownerEmail: form.ownerEmail }); setFiles([]) }}>
                Post another
              </button>
            )}
          </div>
        </div>
        </div>
      </div>
    )
  }

  if (loadingEdit) return <div className="page-loading">Loading listing…</div>

  return (
    <div className="post-page-shell">
      {/* Minimal top bar replacing the main header */}
      <div className="post-topbar">
        <a
          href="/"
          className="post-topbar-logo"
          aria-label="MadrasVeedu home"
          onClick={(e) => {
            e.preventDefault()
            attemptExit('/')
          }}
        >
          <span className="post-topbar-brand">MadrasVeedu</span>
        </a>
        <span className="post-topbar-title">{editing ? 'Edit Property' : 'Post Property — Free'}</span>
        <button
          type="button"
          className="btn btn-ghost post-topbar-back"
          onClick={() => attemptExit()}
        >
          ✕ Exit
        </button>
      </div>

      <div className="container post-page">
      <div className="post-head">
        <h1>{editing ? 'Edit your property' : 'Post your property for free'}</h1>
        <p className="muted">
          {editing
            ? 'Saving changes sends the listing back to our admin team for approval.'
            : 'Fill in all property details below. Our admin team reviews every listing before it goes live.'}
        </p>
      </div>

      {showMapPicker && (
        <MapPicker
          onClose={() => setShowMapPicker(false)}
          onPick={(loc: MapPickedLocation) => {
            setIsDirty(true)
            setForm((f) => ({
              ...f,
              city: loc.city || f.city,
              locality: loc.locality || f.locality,
              address: loc.address || f.address,
              postalCode: loc.postalCode || f.postalCode,
            }))
            setShowMapPicker(false)
          }}
        />
      )}

      <form className="post-form" onSubmit={submit} noValidate>
        {/* Step 1 – Basic Information */}
        <section className="panel">
          <h2><span className="step">1</span> Basic Information</h2>
          <div className="form-grid">
            <label>
              Building Type
              <select value={form.buildingType} onChange={(e) => set('buildingType', e.target.value)}>
                {BUILDING_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>

            <label>
              Listing Type
              <select
                value={form.listingSubType}
                onChange={(e) => {
                  const sub = e.target.value
                  setForm((f) => ({ ...f, listingSubType: sub, listingType: sub === 'Sell' ? 'sale' : 'rent' }))
                }}
              >
                {LISTING_SUBTYPES.map((t) => <option key={t} value={t}>{t === 'Sell' ? 'Sell (For Sale)' : t}</option>)}
              </select>
            </label>

            <label>
              User Type *
              <select value={form.postedBy} onChange={(e) => set('postedBy', e.target.value as FormState['postedBy'])}>
                <option value="owner">Owner</option>
                <option value="agent">Broker / Agent</option>
                <option value="builder">Builder</option>
              </select>
            </label>

            {form.postedBy === 'builder' && (
              <label>
                Builder / Developer Name *
                <input required value={form.builderName} onChange={(e) => set('builderName', e.target.value)} placeholder="e.g. Prestige Group / Casagrand" />
              </label>
            )}

            <label>
              Property Type *
              <select value={form.propertyType} onChange={(e) => set('propertyType', e.target.value)}>
                {PROPERTY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>

            {!isPlot && (
              <label>
                Property Age (years)
                <input type="number" min={0} value={form.propertyAge} onChange={(e) => set('propertyAge', e.target.value)} placeholder="e.g. 2" />
              </label>
            )}
            <label>
              Property Status
              <select value={form.propertyStatus} onChange={(e) => set('propertyStatus', e.target.value)}>
                {PROPERTY_STATUS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>

            <label className="span-2">
              Property Name / Listing Title *
              <input required minLength={5} maxLength={120} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Luxury 3 BHK Sea View Apartment" />
            </label>

            <label>
              City *
              <input required value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Chennai" />
            </label>

            <label>
              Locality *
              <input list="post-localities" required value={form.locality} onChange={(e) => set('locality', e.target.value)} placeholder="e.g. Adyar" />
              <datalist id="post-localities">{CHENNAI_LOCALITIES.map((l) => <option key={l} value={l} />)}</datalist>
            </label>

            <label className="span-2">
              Full Address *
              <input required value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Street / project / landmark..." maxLength={300} />
            </label>

            <label>
              Postal Code
              <input inputMode="numeric" maxLength={6} value={form.postalCode} onChange={(e) => set('postalCode', e.target.value.replace(/\D/g, ''))} placeholder="e.g. 600020" />
            </label>

            <div className="map-pin-btn-wrap">
              <button
                type="button"
                className="btn map-pin-btn"
                onClick={() => setShowMapPicker(true)}
              >
                📍 Pick on Map
              </button>
              <span className="muted small">Auto-fill city, locality, address &amp; pincode from map</span>
            </div>
          </div>
        </section>

        {/* Step 2 – Property Details */}
        <section className="panel">
          <h2><span className="step">2</span> Property Details</h2>
          <div className="form-grid">
            {isPlot ? (
              <>
                <label>
                  Plot Type *
                  <select value={form.plotType} onChange={(e) => set('plotType', e.target.value)}>
                    {PLOT_TYPES.map((v) => <option key={v}>{v}</option>)}
                  </select>
                </label>
                <label>
                  Plot Size *
                  <select value={form.plotSize} onChange={(e) => setForm((f) => ({ ...f, plotSize: e.target.value, customPlotSize: e.target.value === 'Other' ? f.customPlotSize : '' }))}>
                    {PLOT_SIZES.map((v) => <option key={v}>{v}</option>)}
                  </select>
                </label>
                {form.plotSize === 'Other' && (
                  <label>
                    Custom Plot Size *
                    <input value={form.customPlotSize} onChange={(e) => set('customPlotSize', e.target.value)} placeholder="e.g. 40×70 or 2400 sq.ft" />
                  </label>
                )}
                <label>
                  Road Facing *
                  <select value={form.roadFacing} onChange={(e) => set('roadFacing', e.target.value)}>
                    {DIRECTIONS.map((v) => <option key={v}>{v}</option>)}
                  </select>
                </label>
                <label>
                  Plot Age (years) *
                  <input type="number" min={0} value={form.plotAge} onChange={(e) => set('plotAge', e.target.value)} placeholder="e.g. 2" />
                </label>
                <label>
                  Plot Dimensions *
                  <input value={form.plotDimension} onChange={(e) => set('plotDimension', e.target.value)} placeholder="e.g. 30 × 40" />
                </label>
                <label>
                  Plot Dimension Unit *
                  <select value={form.plotDimensionUnit} onChange={(e) => set('plotDimensionUnit', e.target.value)}>
                    {DIM_UNITS.map((v) => <option key={v}>{v}</option>)}
                  </select>
                </label>
                <label>
                  Plot Area (sq.ft) *
                  <input type="number" min={1} required value={form.areaSqft} onChange={(e) => set('areaSqft', e.target.value)} placeholder="e.g. 1200" />
                </label>
              </>
            ) : (
              <>
                {showBedrooms && (
                  <label>
                    Bedroom Configuration
                    <select value={form.bedroom} onChange={(e) => set('bedroom', e.target.value)}>
                      {BEDROOMS.map((v) => <option key={v}>{v}</option>)}
                    </select>
                  </label>
                )}
                {showBathrooms && (
                  <label>
                    Bathrooms
                    <select value={form.bathrooms} onChange={(e) => set('bathrooms', e.target.value)}>
                      {BATHROOMS.map((v) => <option key={v}>{v}</option>)}
                    </select>
                  </label>
                )}
                {showBalconies && (
                  <label>
                    Balconies
                    <select value={form.balconies} onChange={(e) => set('balconies', e.target.value)}>
                      {BALCONIES.map((v) => <option key={v}>{v}</option>)}
                    </select>
                  </label>
                )}
                {showBedrooms && (
                  <label>
                    Door Facing
                    <select value={form.doorFacing} onChange={(e) => set('doorFacing', e.target.value)}>
                      {DIRECTIONS.map((v) => <option key={v}>{v}</option>)}
                    </select>
                  </label>
                )}
                {showFurnishing && (
                  <label>
                    Furnishing Status
                    <select value={form.furnishing} onChange={(e) => set('furnishing', e.target.value)}>
                      <option value="unfurnished">Unfurnished</option>
                      <option value="semi_furnished">Semi Furnished</option>
                      <option value="fully_furnished">Furnished</option>
                    </select>
                  </label>
                )}
                {showProjectDetails && (
                  <label>
                    Total Project Floors
                    <input type="number" min={0} value={form.totalProjectFloors} onChange={(e) => set('totalProjectFloors', e.target.value)} placeholder="e.g. 15" />
                  </label>
                )}
                {showProjectDetails && (
                  <label>
                    Possession Date
                    <input type="date" value={form.possessionDate} onChange={(e) => set('possessionDate', e.target.value)} />
                  </label>
                )}
                <label>
                  Super Built-Up Area (sq.ft) *
                  <input type="number" min={1} required value={form.areaSqft} onChange={(e) => set('areaSqft', e.target.value)} placeholder="e.g. 1250" />
                </label>
                {showCarpetArea && (
                  <label>
                    Carpet Area (sq.ft)
                    <input type="number" min={0} value={form.carpetArea} onChange={(e) => set('carpetArea', e.target.value)} placeholder="e.g. 980" />
                  </label>
                )}
                {showProjectDetails && (
                  <label>
                    Project Area (Acres)
                    <input value={form.projectArea} onChange={(e) => set('projectArea', e.target.value)} placeholder="e.g. 7.98 Acres" />
                  </label>
                )}
                {showProjectDetails && (
                  <label>
                    Total Units
                    <input type="number" min={0} value={form.totalUnits} onChange={(e) => set('totalUnits', e.target.value)} placeholder="e.g. 910" />
                  </label>
                )}
                {showProjectDetails && (
                  <label>
                    Number of Towers / Blocks
                    <input type="number" min={0} value={form.towers} onChange={(e) => set('towers', e.target.value)} placeholder="e.g. 5" />
                  </label>
                )}
                {showProjectDetails && (
                  <label>
                    Number of Lifts (per Tower)
                    <input type="number" min={0} value={form.noOfLifts} onChange={(e) => set('noOfLifts', e.target.value)} placeholder="e.g. 3" />
                  </label>
                )}
                {showParking && (
                  <label>
                    Parking Type
                    <select value={form.parkingType} onChange={(e) => set('parkingType', e.target.value)}>
                      <option value="">Select Parking Type</option>
                      {PARKING_TYPES.map((v) => <option key={v}>{v}</option>)}
                    </select>
                  </label>
                )}
              </>
            )}
          </div>

          {!isPlot && (
            <>
              <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  <strong>Available BHK Unit Configurations</strong>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        set('unitConfigurations', [
                          ...form.unitConfigurations,
                          { bhk: '1 BHK', area: '650 sq.ft', carpetArea: '450 sq.ft', price: '₹45 Lac', bathrooms: '1', balconies: '1', status: 'Ready to Move' },
                          { bhk: '2 BHK', area: '1050 sq.ft', carpetArea: '750 sq.ft', price: '₹75 Lac', bathrooms: '2', balconies: '1', status: 'Ready to Move' },
                          { bhk: '3 BHK', area: '1450 sq.ft', carpetArea: '1050 sq.ft', price: '₹1.15 Cr', bathrooms: '3', balconies: '2', status: 'Ready to Move' },
                        ])
                      }
                    >
                      + Quick Add (1, 2 &amp; 3 BHK)
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        set('unitConfigurations', [
                          ...form.unitConfigurations,
                          { bhk: `${form.unitConfigurations.length + 1} BHK`, area: '', carpetArea: '', price: '', bathrooms: '2', balconies: '1', status: 'Ready to Move' },
                        ])
                      }
                    >
                      + Add BHK Config
                    </button>
                  </div>
                </div>
                {form.unitConfigurations.map((cfg, idx) => (
                  <div key={idx} className="form-grid" style={{ padding: 12, marginBottom: 10, borderRadius: 10, background: 'var(--pink-50)', border: '1px solid var(--border)' }}>
                    <label>
                      BHK Type
                      <select
                        value={cfg.bhk}
                        onChange={(e) => {
                          const list = [...form.unitConfigurations]
                          list[idx] = { ...list[idx], bhk: e.target.value }
                          set('unitConfigurations', list)
                        }}
                      >
                        {['1 RK', '1 BHK', '1.5 BHK', '2 BHK', '2.5 BHK', '3 BHK', '4 BHK', '5 BHK', 'Studio', 'Duplex', 'Penthouse'].map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Super Built-Up Area
                      <input
                        value={cfg.area}
                        placeholder="e.g. 1250 sq.ft"
                        onChange={(e) => {
                          const list = [...form.unitConfigurations]
                          list[idx] = { ...list[idx], area: e.target.value }
                          set('unitConfigurations', list)
                        }}
                      />
                    </label>
                    <label>
                      Carpet Area
                      <input
                        value={cfg.carpetArea}
                        placeholder="e.g. 850 sq.ft"
                        onChange={(e) => {
                          const list = [...form.unitConfigurations]
                          list[idx] = { ...list[idx], carpetArea: e.target.value }
                          set('unitConfigurations', list)
                        }}
                      />
                    </label>
                    <label>
                      Price
                      <input
                        value={cfg.price}
                        placeholder="e.g. ₹75 Lac"
                        onChange={(e) => {
                          const list = [...form.unitConfigurations]
                          list[idx] = { ...list[idx], price: e.target.value }
                          set('unitConfigurations', list)
                        }}
                      />
                    </label>
                    <label>
                      Status
                      <select
                        value={cfg.status}
                        onChange={(e) => {
                          const list = [...form.unitConfigurations]
                          list[idx] = { ...list[idx], status: e.target.value }
                          set('unitConfigurations', list)
                        }}
                      >
                        {['Ready to Move', 'Under Construction', 'Available', 'Booking Open'].map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    </label>
                    <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-ghost danger btn-sm"
                        onClick={() => set('unitConfigurations', form.unitConfigurations.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <label className="filter-label">Amenities</label>
              <div className="chip-row">
                {AMENITIES.map((a) => (
                  <button
                    type="button"
                    key={a}
                    className={`chip ${form.amenities.includes(a) ? 'active' : ''}`}
                    onClick={() => set('amenities', form.amenities.includes(a) ? form.amenities.filter((x) => x !== a) : [...form.amenities, a])}
                  >
                    {a}
                  </button>
                ))}
                {form.amenities
                  .filter((a) => !AMENITIES.includes(a))
                  .map((a) => (
                    <button
                      type="button"
                      key={a}
                      className="chip active"
                      onClick={() => set('amenities', form.amenities.filter((x) => x !== a))}
                    >
                      {a} ✕
                    </button>
                  ))}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10, maxWidth: 460 }}>
                <input
                  value={customAmenity}
                  onChange={(e) => setCustomAmenity(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addCustomAmenity()
                    }
                  }}
                  placeholder="Add custom amenity (e.g. CCTV, 24X7 Water)..."
                />
                <button type="button" className="btn btn-ghost btn-sm" onClick={addCustomAmenity}>
                  + Add Amenity
                </button>
              </div>
              <div style={{ marginTop: 12 }}>
                <label className="small muted">
                  Amenities Text / Highlights
                  <textarea rows={2} value={form.amenitiesText} onChange={(e) => set('amenitiesText', e.target.value)} placeholder="Type additional amenities highlights..." />
                </label>
              </div>
            </>
          )}
        </section>

        {/* Step 3 – Pricing & Description */}
        <section className="panel">
          <h2><span className="step">3</span> Pricing &amp; Description</h2>
          <div className="form-grid">
            {showFloors && (
              <>
                <label>
                  Total Floors
                  <input type="number" min={0} value={form.totalFloors} onChange={(e) => set('totalFloors', e.target.value)} placeholder="e.g. 4" />
                </label>
                <label>
                  Property Floor
                  <input type="number" min={0} value={form.selectedFloor} onChange={(e) => set('selectedFloor', e.target.value)} placeholder="e.g. 2" />
                </label>
              </>
            )}

            <label>
              {form.listingType === 'rent' ? 'Monthly Rent *' : 'Expected Price *'}
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="number" min={0} step="any" required value={form.priceAmount} onChange={(e) => set('priceAmount', e.target.value)} placeholder="e.g. 85" />
                <select value={form.priceUnit} onChange={(e) => set('priceUnit', e.target.value as FormState['priceUnit'])} style={{ width: 120 }}>
                  <option value="Lac">Lac</option>
                  <option value="Cr">Cr</option>
                  <option value="Rs">₹ (exact)</option>
                </select>
              </div>
              {computedPrice > 0 && <small className="hint">{formatPrice(computedPrice, form.listingType)}</small>}
            </label>

            {showMaintenance && (
              <label>
                Maintenance Charges (₹ / month)
                <input type="number" min={0} value={form.maintenanceCharge} onChange={(e) => set('maintenanceCharge', e.target.value)} placeholder="e.g. 2500" />
              </label>
            )}

            {showPricePerSqft && (
              <label>
                Price Per Sq.ft. (₹)
                <input type="number" min={0} value={form.pricePerSqft} onChange={(e) => set('pricePerSqft', e.target.value)} placeholder="e.g. 7500" />
              </label>
            )}

            {showLaunchDate && (
              <label>
                Project Launch Date
                <input type="date" value={form.launchDate} onChange={(e) => set('launchDate', e.target.value)} />
              </label>
            )}

            {showReraApprovals && (
              <label>
                RERA Registration Number
                <input value={form.reraNumber} onChange={(e) => set('reraNumber', e.target.value)} placeholder="e.g. TN/01/Building/0001/2024" />
              </label>
            )}

            {showReraApprovals && (
              <label className="span-2">
                Approvals / Certifications
                <input value={form.approvals} onChange={(e) => set('approvals', e.target.value)} placeholder="e.g. DTCP Approved, CMDA Approved, RERA Registered" />
              </label>
            )}

            <label className="span-2">
              Property Highlights
              <input value={form.propertyHighlights} onChange={(e) => set('propertyHighlights', e.target.value)} placeholder="e.g. Corner property, 100m from Metro station, North-East facing" />
            </label>

            <label className="span-2">
              Property Description
              <textarea rows={4} maxLength={4000} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Detailed description of the property, neighborhood, amenities..." />
            </label>
          </div>
        </section>

        {/* Step 4 – Photos & Documents */}
        <section className="panel">
          <h2><span className="step">4</span> Photos &amp; Documents <small className="muted">({totalImages}/{MAX_IMAGES})</small></h2>
          <p className="muted small">Minimum {MIN_IMAGES} images required · Upload up to {MAX_IMAGES} images (JPG, PNG, WEBP, max 5 MB each).</p>
          <div className="upload-grid">
            {existingImages.map((src, i) => (
              <div className="upload-thumb" key={src}>
                <img src={src} alt="" />
                {i === 0 && <span className="badge badge-featured" style={{ position: 'absolute', left: 4, top: 4 }}>Cover</span>}
                <button
                  type="button"
                  onClick={() => {
                    setIsDirty(true)
                    setExistingImages((imgs) => imgs.filter((x) => x !== src))
                  }}
                  aria-label="Remove photo"
                >×</button>
              </div>
            ))}
            {previews.map((src, i) => (
              <div className="upload-thumb" key={src}>
                <img src={src} alt="" />
                {existingImages.length === 0 && i === 0 && <span className="badge badge-featured" style={{ position: 'absolute', left: 4, top: 4 }}>Cover</span>}
                <button
                  type="button"
                  onClick={() => {
                    setIsDirty(true)
                    setFiles((fs) => fs.filter((_, j) => j !== i))
                  }}
                  aria-label="Remove photo"
                >×</button>
              </div>
            ))}
            {totalImages < MAX_IMAGES && (
              <label className="upload-drop">
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
                <span>＋</span>
                <small>Add photos</small>
              </label>
            )}
          </div>

          <div className="form-grid" style={{ marginTop: 16 }}>
            {showPaymentPlan && (
              <label className="span-2">
                Payment Plan Details / Milestones (Text)
                <textarea rows={3} value={form.paymentPlanText} onChange={(e) => set('paymentPlanText', e.target.value)} placeholder="e.g. 10% on Booking, 20% on Agreement, 40% Construction Linked..." />
              </label>
            )}
            <label className="span-2">
              Property Video Link
              <input value={form.propertyVideo} onChange={(e) => set('propertyVideo', e.target.value)} placeholder="e.g. https://www.youtube.com/watch?v=..." />
            </label>
          </div>
        </section>

        {/* Step 5 – Contact Details */}
        <section className="panel">
          <h2><span className="step">5</span> Contact Details</h2>
          <div className="form-grid">
            <label>
              Contact Name *
              <input required value={form.contactName} onChange={(e) => set('contactName', e.target.value)} />
            </label>
            <label>
              Email Address
              <input type="email" value={form.ownerEmail} onChange={(e) => set('ownerEmail', e.target.value)} placeholder="seller@example.com" />
            </label>
            <label>
              Phone Number *
              <input type="tel" maxLength={10} required value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value.replace(/\D/g, ''))} placeholder="10-digit mobile number" />
            </label>
          </div>
        </section>

        {error && <div className="alert alert-error">{error}</div>}
        <div className="post-submit">
          <p className="muted small">By submitting you confirm the details are genuine. The listing will be visible after admin approval.</p>
          <div className="btn-row">
            <button type="button" className="btn btn-ghost" onClick={() => attemptExit()}>Cancel</button>
            <button className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? 'Submitting…' : editing ? 'Save & resubmit' : 'Submit for approval'}
            </button>
          </div>
        </div>
      </form>
    </div>

    <UnsavedChangesDialog
      open={showExitDialog}
      title="Unsaved Changes"
      message="You have unsaved changes in this property form. Do you want to keep editing or exit?"
      keepEditingLabel="Keep Editing"
      exitLabel="Exit"
      onKeepEditing={keepEditing}
      onExit={confirmExit}
    />
    </div>
  )
}
