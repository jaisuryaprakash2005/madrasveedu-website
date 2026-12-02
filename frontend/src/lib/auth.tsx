import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, api, getToken, setToken } from './api'
import type { User } from './types'

const FB_USER_KEY = 'mv_fb_user'

function readLocalFbUser(): User | null {
  try {
    const raw = localStorage.getItem(FB_USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

function writeLocalFbUser(u: User | null) {
  try {
    if (u) localStorage.setItem(FB_USER_KEY, JSON.stringify(u))
    else localStorage.removeItem(FB_USER_KEY)
  } catch {
    // ignore storage errors
  }
}

interface AuthState {
  user: User | null
  loading: boolean
  loginModalOpen: boolean
  openLoginModal: () => void
  closeLoginModal: () => void
  login: (email: string, password: string) => Promise<void>
  register: (input: { name: string; email: string; phone: string; password: string }) => Promise<void>
  sendOtp: (phone: string) => Promise<{ message: string; devOtp?: string }>
  verifyOtp: (phone: string, otp: string, name?: string) => Promise<void>
  firebasePhoneLogin: (firebaseToken: string, phone: string, name?: string) => Promise<void>
  firebaseGoogleLogin: (firebaseToken: string, extra?: { email?: string; name?: string; avatarUrl?: string }) => Promise<void>
  updateProfile: (input: {
    name?: string
    email?: string
    username?: string
    bio?: string
    city?: string
    avatarUrl?: string
    communityOnboarded?: boolean
  }) => Promise<void>
  uploadAvatar: (file: File) => Promise<string>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => !!getToken())
  const [loginModalOpen, setLoginModalOpen] = useState(false)

  useEffect(() => {
    const tok = getToken()
    if (!tok) return
    if (tok === 'firebase-local') {
      const localUser = readLocalFbUser()
      if (localUser) setUser(localUser)
      else setToken(null)
      setLoading(false)
      return
    }
    api<{ user: User }>('/auth/me')
      .then((r) => setUser(r.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
  }, [])

  const openLoginModal = useCallback(() => setLoginModalOpen(true), [])
  const closeLoginModal = useCallback(() => setLoginModalOpen(false), [])

  const login = useCallback(async (email: string, password: string) => {
    const r = await api<{ token: string; user: User }>('/auth/login', { method: 'POST', body: { email, password } })
    setToken(r.token)
    setUser(r.user)
  }, [])

  const register = useCallback(async (input: { name: string; email: string; phone: string; password: string }) => {
    const r = await api<{ token: string; user: User }>('/auth/register', { method: 'POST', body: input })
    setToken(r.token)
    setUser(r.user)
  }, [])

  const sendOtp = useCallback(async (phone: string) => {
    return api<{ message: string; devOtp?: string }>('/auth/send-otp', {
      method: 'POST',
      body: { phone },
    })
  }, [])

  const verifyOtp = useCallback(async (phone: string, otp: string, name?: string) => {
    const r = await api<{ token: string; user: User }>('/auth/verify-otp', {
      method: 'POST',
      body: { phone, otp, name },
    })
    setToken(r.token)
    setUser(r.user)
    setLoginModalOpen(false)
  }, [])

  const firebasePhoneLogin = useCallback(async (firebaseToken: string, phone: string, name?: string) => {
    const r = await api<{ token: string; user: User }>('/auth/firebase-phone-login', {
      method: 'POST',
      body: { firebaseToken, phone, name },
    })
    setToken(r.token)
    setUser(r.user)
    setLoginModalOpen(false)
  }, [])

  const firebaseGoogleLogin = useCallback(
    async (firebaseToken: string, extra?: { email?: string; name?: string; avatarUrl?: string }) => {
      try {
        const r = await api<{ token: string; user: User }>('/auth/firebase-google-login', {
          method: 'POST',
          body: { firebaseToken, ...extra },
        })
        writeLocalFbUser(null)
        setToken(r.token)
        setUser(r.user)
        setLoginModalOpen(false)
      } catch (err) {
        // When hosted statically (e.g. GitHub Pages without a backend), keep the Firebase session locally.
        if (err instanceof ApiError && (err.status === 404 || err.status === 405 || err.status === 0)) {
          const fallbackUser: User = {
            id: 1,
            name: extra?.name?.trim() || extra?.email?.split('@')[0] || 'Member',
            email: extra?.email?.trim() || '',
            phone: '',
            role: 'user',
            avatarUrl: extra?.avatarUrl || '',
            city: 'Chennai',
            communityOnboarded: false,
            createdAt: new Date().toISOString(),
          }
          writeLocalFbUser(fallbackUser)
          setToken('firebase-local')
          setUser(fallbackUser)
          setLoginModalOpen(false)
          return
        }
        throw err
      }
    },
    [],
  )

  const updateProfile = useCallback(
    async (input: {
      name?: string
      email?: string
      username?: string
      bio?: string
      city?: string
      avatarUrl?: string
      communityOnboarded?: boolean
    }) => {
      if (getToken() === 'firebase-local') {
        setUser((prev) => {
          if (!prev) return prev
          const updated: User = { ...prev, ...input }
          writeLocalFbUser(updated)
          return updated
        })
        return
      }
      const r = await api<{ user: User }>('/auth/profile', {
        method: 'PATCH',
        body: input,
      })
      setUser(r.user)
    },
    [],
  )

  const uploadAvatar = useCallback(async (file: File) => {
    const fd = new FormData()
    fd.append('avatar', file)
    const token = getToken()
    const res = await fetch('/api/auth/avatar', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    })
    const data = (await res.json().catch(() => ({}))) as { avatarUrl?: string; user?: User; message?: string }
    if (!res.ok || !data.avatarUrl) {
      throw new Error(data.message ?? 'Could not upload photo')
    }
    if (data.user) setUser(data.user)
    return data.avatarUrl
  }, [])

  const logout = useCallback(() => {
    writeLocalFbUser(null)
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      loginModalOpen,
      openLoginModal,
      closeLoginModal,
      login,
      register,
      sendOtp,
      verifyOtp,
      firebasePhoneLogin,
      firebaseGoogleLogin,
      updateProfile,
      uploadAvatar,
      logout,
    }),
    [
      user,
      loading,
      loginModalOpen,
      openLoginModal,
      closeLoginModal,
      login,
      register,
      sendOtp,
      verifyOtp,
      firebasePhoneLogin,
      firebaseGoogleLogin,
      updateProfile,
      uploadAvatar,
      logout,
    ],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
