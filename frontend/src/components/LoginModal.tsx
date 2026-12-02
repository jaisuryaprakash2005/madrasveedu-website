import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from 'firebase/auth'
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import logo from '../assets/logo.png'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { firebaseAuth } from '../lib/firebase'
import { X } from './DetailIcons'
import styles from './LoginModal.module.css'

export default function LoginModal() {
  const { loginModalOpen, closeLoginModal, firebasePhoneLogin } = useAuth()
  const navigate = useNavigate()

  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', ''])
  const [countdown, setCountdown] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const confirmationRef = useRef<ConfirmationResult | null>(null)
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null)

  useEffect(() => {
    if (!loginModalOpen) {
      if (recaptchaRef.current) {
        recaptchaRef.current.clear()
        recaptchaRef.current = null
      }
      confirmationRef.current = null
      return
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') closeLoginModal()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [loginModalOpen, closeLoginModal])

  useEffect(() => {
    if (countdown <= 0) return
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  if (!loginModalOpen) return null

  const cleanPhone = phone.replace(/\D/g, '').slice(0, 10)

  const handleSendOtp = async (e?: FormEvent) => {
    if (e) e.preventDefault()
    if (!name.trim()) {
      setError('Please enter your full name.')
      return
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number.')
      return
    }
    setBusy(true)
    setError('')
    confirmationRef.current = null

    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(firebaseAuth, 'mv-recaptcha-container', {
          size: 'invisible',
        })
      }
      const confirmation = await signInWithPhoneNumber(firebaseAuth, `+91${cleanPhone}`, recaptchaRef.current)
      confirmationRef.current = confirmation
      setOtpDigits(['', '', '', '', '', ''])
      setStep('otp')
      setCountdown(30)
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } catch (fbErr) {
      if (recaptchaRef.current) {
        recaptchaRef.current.clear()
        recaptchaRef.current = null
      }
      const msg = fbErr instanceof Error ? fbErr.message : 'Failed to send OTP via Firebase'
      setError(msg)
    } finally {
      setBusy(false)
    }
  }

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...otpDigits]
    next[index] = digit
    setOtpDigits(next)
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length === 6) {
      e.preventDefault()
      setOtpDigits(pasted.split(''))
      otpRefs.current[5]?.focus()
    }
  }

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault()
    const otp = otpDigits.join('')
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.')
      return
    }
    if (!confirmationRef.current) {
      setError('OTP session expired. Please request a new OTP.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const cred = await confirmationRef.current.confirm(otp)
      const idToken = await cred.user.getIdToken()
      await firebasePhoneLogin(idToken, cleanPhone, name.trim())
      setStep('phone')
      setPhone('')
      setName('')
      setOtpDigits(['', '', '', '', '', ''])
      confirmationRef.current = null
    } catch (err) {
      setError(err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Invalid or expired OTP')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.overlay} onClick={closeLoginModal} role="dialog" aria-modal="true" aria-label="Mobile OTP Login">
      <div id="mv-recaptcha-container" />
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={styles.closeBtn} onClick={closeLoginModal} aria-label="Close login popup">
          <X size={18} />
        </button>

        <div className={styles.header}>
          <img src={logo} alt="MadrasVeedu.com" className={styles.logo} />
          <h2 className={styles.title}>{step === 'phone' ? 'Login with Mobile' : 'Verify OTP'}</h2>
          <p className={styles.subtitle}>
            {step === 'phone'
              ? 'Enter your name and mobile number to receive an SMS OTP'
              : 'Enter the 6-digit code sent to your mobile number'}
          </p>
        </div>

        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className={styles.form}>
            <div>
              <label htmlFor="otp-name-input" className={styles.fieldLabel}>Full Name</label>
              <input
                id="otp-name-input"
                type="text"
                autoFocus
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="otp-phone-input" className={styles.fieldLabel}>Mobile Number</label>
              <div className={styles.phoneWrap}>
                <span className={styles.countryCode}>+91</span>
                <input
                  id="otp-phone-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="Enter 10-digit mobile number"
                  className={styles.phoneInput}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  required
                />
              </div>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <button type="submit" disabled={busy || !name.trim() || cleanPhone.length < 10} className={styles.submitBtn}>
              {busy ? 'Sending OTP…' : 'Get OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className={styles.form}>
            <div className={styles.sentBanner}>
              <span>
                OTP sent to <strong>+91 {cleanPhone}</strong>
                {name.trim() ? ` (${name.trim()})` : ''}
              </span>
              <button
                type="button"
                className={styles.changeBtn}
                onClick={() => {
                  setStep('phone')
                  setError('')
                }}
              >
                Change
              </button>
            </div>

            <div>
              <span className={styles.fieldLabel}>Enter 6-Digit OTP</span>
              <div className={styles.otpRow}>
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={`OTP digit ${idx + 1}`}
                    className={styles.otpBox}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                  />
                ))}
              </div>
            </div>

            <div className={styles.resendRow}>
              <span>Didn&apos;t receive the code?</span>
              <button
                type="button"
                className={styles.resendBtn}
                disabled={countdown > 0 || busy}
                onClick={() => handleSendOtp()}
              >
                {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
              </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <button type="submit" disabled={busy || otpDigits.join('').length < 6} className={styles.submitBtn}>
              {busy ? 'Verifying…' : 'Verify & Login'}
            </button>
          </form>
        )}

        <div className={styles.footerNote}>
          Or{' '}
          <button
            type="button"
            className={styles.emailLink}
            onClick={() => {
              closeLoginModal()
              navigate('/login')
            }}
          >
            login with email &amp; password
          </button>
        </div>
      </div>
    </div>
  )
}
