import { useCallback, useEffect, useRef, useState } from 'react'
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'

interface MyProperty {
  id: number
  title: string
  locality: string
  city: string
  status: string
}

function getCroppedBlob(img: HTMLImageElement, crop: PixelCrop): Promise<Blob> {
  const canvas = document.createElement('canvas')
  const scaleX = img.naturalWidth / img.width
  const scaleY = img.naturalHeight / img.height
  canvas.width = crop.width
  canvas.height = crop.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, crop.x * scaleX, crop.y * scaleY, crop.width * scaleX, crop.height * scaleY, 0, 0, crop.width, crop.height)
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob)
      else reject(new Error('Canvas toBlob failed'))
    }, 'image/jpeg', 0.9)
  })
}

export default function CreateCommunityPost() {
  const navigate = useNavigate()
  const { user } = useAuth()

  /* form state */
  const [title, setTitle]           = useState('')
  const [description, setDesc]      = useState('')
  const [propertyId, setPropertyId] = useState<number | ''>('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState('')
  const [success, setSuccess]       = useState(false)

  /* image + crop state */
  const [imgSrc, setImgSrc]         = useState<string>('')
  const [crop, setCrop]             = useState<Crop>()
  const [completedCrop, setCompleted] = useState<PixelCrop>()
  const [showCrop, setShowCrop]     = useState(false)
  const [croppedPreview, setCroppedPreview] = useState<string>('')
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  /* properties dropdown */
  const [myProps, setMyProps] = useState<MyProperty[]>([])
  const [loadingProps, setLoadingProps] = useState(true)
  useEffect(() => {
    if (!user) {
      setLoadingProps(false)
      return
    }
    api<{ items: MyProperty[] }>('/my/properties')
      .then(r => setMyProps(r.items ?? []))
      .catch(() => {})
      .finally(() => setLoadingProps(false))
  }, [user])

  /* file pick → show crop modal */
  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setImgSrc(reader.result as string)
      setCrop(undefined)
      setCompleted(undefined)
      setCroppedPreview('')
      setCroppedBlob(null)
      setShowCrop(true)
    }
    reader.readAsDataURL(file)
  }

  /* Apply crop */
  const applyCrop = useCallback(async () => {
    if (!imgRef.current || !completedCrop) return
    try {
      const blob = await getCroppedBlob(imgRef.current, completedCrop)
      const url = URL.createObjectURL(blob)
      setCroppedPreview(url)
      setCroppedBlob(blob)
      setShowCrop(false)
    } catch {
      setError('Failed to crop image')
    }
  }, [completedCrop])

  /* submit */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) { setError('Title is required'); return }
    if (!description.trim()) { setError('Description is required'); return }

    setError('')
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('title', title.trim())
      fd.append('description', description.trim())
      if (propertyId) fd.append('propertyId', String(propertyId))
      if (croppedBlob) {
        fd.append('image', croppedBlob, 'post-image.jpg')
      }

      const token = localStorage.getItem('mv_token')
      const res = await fetch('/api/community/posts', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { message?: string }
        throw new Error(data.message ?? 'Failed to submit post')
      }
      setSuccess(true)
      setTimeout(() => navigate('/community'), 2500)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="create-post-page">
        <div className="create-post-success">
          <div className="create-post-success-icon">✅</div>
          <h2>Post Submitted!</h2>
          <p>Your post is under review. It'll appear on the Community page once approved.</p>
          <p style={{ fontSize: '.85rem', color: '#888' }}>Redirecting to Community…</p>
        </div>
      </div>
    )
  }

  if (!loadingProps && myProps.length === 0) {
    return (
      <div className="create-post-page">
        <div className="create-post-wrap">
          <div className="cpr-card">
            <div className="cpr-badge">🏠</div>
            <h2 className="cpr-title">Property Listing Required</h2>
            <p className="cpr-desc">
              To keep our community high-quality, authentic, and verified, only members who have listed at least one property on MadrasVeedu can create community posts.
            </p>
            <div className="cpr-perks">
              <div className="cpr-perk-item">
                <span className="cpr-check">✓</span> <strong>100% Free</strong> property listing across Chennai
              </div>
              <div className="cpr-perk-item">
                <span className="cpr-check">✓</span> Connect with direct buyers & verified tenants
              </div>
              <div className="cpr-perk-item">
                <span className="cpr-check">✓</span> Unlock community discussions, tips & story sharing
              </div>
            </div>
            <div className="cpr-actions">
              <button className="btn btn-primary" onClick={() => navigate('/post-property')}>
                Post Property Free →
              </button>
              <button className="btn btn-ghost" onClick={() => navigate('/community')}>
                ← Back to Community
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="create-post-page">
      <div className="create-post-wrap">
        <div className="create-post-header">
          <button className="create-post-back" onClick={() => navigate('/community')}>← Back</button>
          <h1 className="create-post-title">Create Community Post</h1>
          <p className="create-post-subtitle">Share your thoughts, property experience or tips with the MadrasVeedu community.</p>
        </div>

        {error && <div className="create-post-error">{error}</div>}

        <form className="create-post-form" onSubmit={handleSubmit}>
          {/* Title */}
          <div className="cpf-group">
            <label className="cpf-label">Post Title *</label>
            <input
              className="cpf-input"
              type="text"
              placeholder="e.g. My experience buying a flat in OMR"
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={200}
              required
            />
          </div>

          {/* Image with crop */}
          <div className="cpf-group">
            <label className="cpf-label">Post Image</label>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={handleFilePick}
            />
            {!croppedPreview ? (
              <div className="cpf-img-placeholder" onClick={() => fileRef.current?.click()}>
                <span>📷</span>
                <span>Click to upload image</span>
                <span style={{ fontSize: '.75rem', color: '#aaa' }}>JPG, PNG or WEBP · Max 5 MB</span>
              </div>
            ) : (
              <div className="cpf-img-preview-wrap">
                <img src={croppedPreview} alt="Preview" className="cpf-img-preview" />
                <div className="cpf-img-actions">
                  <button type="button" className="cpf-img-change" onClick={() => fileRef.current?.click()}>Change</button>
                  <button type="button" className="cpf-img-change" onClick={() => setShowCrop(true)}>Re-crop</button>
                  <button type="button" className="cpf-img-change" style={{ color: 'var(--red)' }} onClick={() => { setCroppedPreview(''); setCroppedBlob(null); setImgSrc('') }}>Remove</button>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="cpf-group">
            <label className="cpf-label">Description *</label>
            <textarea
              className="cpf-textarea"
              placeholder="Describe your experience, tips or property story…"
              value={description}
              onChange={e => setDesc(e.target.value)}
              rows={5}
              maxLength={5000}
              required
            />
            <div className="cpf-char-count">{description.length}/5000</div>
          </div>

          {/* Property link */}
          <div className="cpf-group">
            <label className="cpf-label">Link a Property (optional)</label>
            <select
              className="cpf-select"
              value={propertyId}
              onChange={e => setPropertyId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">— None —</option>
              {myProps.map(p => (
                <option key={p.id} value={p.id}>
                  {p.title} · {p.locality}, {p.city}
                </option>
              ))}
            </select>
            {myProps.length === 0 && (
              <p className="cpf-hint">You have no approved properties to link.</p>
            )}
          </div>

          <button className="btn btn-primary cpf-submit" type="submit" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit Post for Review'}
          </button>
        </form>
      </div>

      {/* Crop Modal */}
      {showCrop && imgSrc && (
        <div className="crop-modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowCrop(false) }}>
          <div className="crop-modal">
            <div className="crop-modal-head">
              <h3>Crop Image</h3>
              <button onClick={() => setShowCrop(false)}>✕</button>
            </div>
            <div className="crop-modal-body">
              <ReactCrop
                crop={crop}
                onChange={c => setCrop(c)}
                onComplete={c => setCompleted(c)}
                aspect={16 / 9}
              >
                <img
                  ref={imgRef}
                  src={imgSrc}
                  alt="Crop"
                  style={{ maxHeight: '60vh', maxWidth: '100%' }}
                />
              </ReactCrop>
            </div>
            <div className="crop-modal-foot">
              <button className="btn btn-ghost" onClick={() => setShowCrop(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={applyCrop} disabled={!completedCrop}>Apply Crop</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
