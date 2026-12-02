import { useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { X } from './DetailIcons'
import styles from './LoginModal.module.css'

export default function ProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, updateProfile } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (open && user) {
      setName(user.name || '')
      setEmail(user.email || '')
      setError('')
      setSaved(false)
    }
  }, [open, user])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !user) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSaved(false)
    try {
      await updateProfile({
        name: name.trim(),
        ...(user.email ? {} : { email: email.trim() }),
      })
      setSaved(true)
      setTimeout(() => onClose(), 700)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update profile')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.overlay} onClick={onClose} role="dialog" aria-modal="true" aria-label="Profile settings">
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close profile popup">
          <X size={18} />
        </button>

        <div className={styles.header}>
          <h2 className={styles.title}>{user.email ? 'Edit Profile' : 'Add Your Gmail / Email'}</h2>
          <p className={styles.subtitle}>
            {user.phone ? `Signed in with +91 ${user.phone}` : 'Update your profile details'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div>
            <label htmlFor="profile-name-input" className={styles.fieldLabel}>Full Name</label>
            <input
              id="profile-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              required
            />
          </div>

          {user.phone && (
            <div>
              <label htmlFor="profile-phone-input" className={styles.fieldLabel}>Mobile Number</label>
              <input
                id="profile-phone-input"
                type="text"
                value={`+91 ${user.phone}`}
                readOnly
                disabled
              />
              <small style={{ color: 'var(--muted)', fontSize: '.74rem' }}>🔒 Mobile number cannot be changed</small>
            </div>
          )}

          <div>
            <label htmlFor="profile-email-input" className={styles.fieldLabel}>
              Gmail / Email Address {user.email ? '' : '(Optional)'}
            </label>
            <input
              id="profile-email-input"
              type="email"
              autoFocus={!user.email}
              value={email}
              onChange={(e) => { if (!user.email) setEmail(e.target.value) }}
              placeholder="e.g. yourname@gmail.com"
              readOnly={!!user.email}
              disabled={!!user.email}
            />
            {user.email && (
              <small style={{ color: 'var(--muted)', fontSize: '.74rem' }}>🔒 Gmail / email cannot be changed</small>
            )}
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {saved && <div className="alert alert-success">Profile saved!</div>}

          <button type="submit" disabled={busy || !name.trim()} className={styles.submitBtn}>
            {busy ? 'Saving…' : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  )
}
