import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'

interface ClientRow {
  id: string
  name: string | null
  slug: string | null
  act_id: string | null
  ig_user_id: string | null
  ig_page_id: string | null
  status: number | null
}

export interface AuthProfile {
  id: string
  client_id: string | null
  full_name: string | null
  email: string | null
  role: 'client' | 'admin'
  client: ClientRow | null
}

interface AuthState {
  profile: AuthProfile | null
  loading: boolean
  signIn: (email: string, password: string, remember?: boolean) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

async function fetchProfile(userId: string, email?: string): Promise<AuthProfile | null> {
  // Single query with embedded JOIN — avoids 2 sequential round-trips
  const { data, error } = await supabase
    .from('profiles')
    .select('*, client:clients(*)')
    .eq('id', userId)
    .single()

  if (error || !data) return null

  return {
    id: data.id,
    client_id: data.client_id,
    full_name: data.full_name,
    email: email ?? null,
    role: data.role as 'client' | 'admin',
    client: (data.client as ClientRow) ?? null,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let done = false
    const safetyTimeout = setTimeout(() => {
      if (!done) { done = true; setLoading(false) }
    }, 3000)

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (done) return
      done = true
      clearTimeout(safetyTimeout)
      if (session?.user) {
        // Detect password recovery flow — don't promote recovery session into a full profile.
        const hash = typeof window !== 'undefined' ? window.location.hash : ''
        const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
        if (hash.includes('type=recovery') || pathname === '/reset-password') {
          // If the recovery link landed somewhere other than /reset-password, redirect there.
          if (pathname !== '/reset-password') {
            window.location.replace('/reset-password' + window.location.hash)
            return
          }
          setLoading(false)
          return
        }
        const noRemember = localStorage.getItem('mindor_remember') === 'false'
        const tabAlive = sessionStorage.getItem('mindor_tab') === '1'
        if (noRemember && !tabAlive) {
          await supabase.auth.signOut()
          setLoading(false)
          return
        }
        try {
          const p = await fetchProfile(session.user.id, session.user.email)
          setProfile(p)
        } catch { /* ignore */ }
      }
      setLoading(false)
    }).catch(() => {
      if (!done) { done = true; clearTimeout(safetyTimeout); setLoading(false) }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Let the dedicated ResetPassword screen handle recovery flow; don't try to load a profile.
      // If the recovery link landed elsewhere (e.g. site root), redirect to /reset-password.
      if (event === 'PASSWORD_RECOVERY') {
        if (typeof window !== 'undefined' && window.location.pathname !== '/reset-password') {
          window.location.replace('/reset-password')
        }
        return
      }
      // While the user is on /reset-password, ignore SIGNED_IN and USER_UPDATED events —
      // those are fired by the recovery flow (recovery link + updateUser) and must NOT
      // promote the recovery session into a fully authenticated profile, or /login will
      // bounce the user to / with a half-valid session after the redirect.
      if (typeof window !== 'undefined' && window.location.pathname === '/reset-password') {
        if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED') return
      }
      if (session?.user) {
        const p = await fetchProfile(session.user.id, session.user.email)
        if (!p && event === 'SIGNED_IN') {
          // OAuth (e.g. Google) succeeded but no profile row exists — sign out to prevent loops.
          await supabase.auth.signOut()
          setProfile(null)
          return
        }
        setProfile(p)
      } else {
        setProfile(null)
      }
    })

    return () => { subscription.unsubscribe(); clearTimeout(safetyTimeout) }
  }, [])

  const signIn = async (email: string, password: string, remember = true) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    if (data.user) {
      const p = await fetchProfile(data.user.id, data.user.email)
      if (!p) {
        await supabase.auth.signOut()
        return { error: 'Perfil não encontrado. Contate o administrador.' }
      }
      if (remember) {
        localStorage.removeItem('mindor_remember')
        sessionStorage.removeItem('mindor_tab')
      } else {
        localStorage.setItem('mindor_remember', 'false')
        sessionStorage.setItem('mindor_tab', '1')
      }
      setProfile(p)
      setLoading(false)
    }
    return { error: null }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    localStorage.removeItem('mindor_remember')
    sessionStorage.removeItem('mindor_tab')
    setProfile(null)
  }

  return (
    <AuthContext.Provider value={{ profile, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
