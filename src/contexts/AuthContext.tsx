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

function isRecoveryFlow(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.location.hash.includes('type=recovery') ||
    window.location.pathname === '/reset-password'
  )
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let initialDone = false

    // Safety valve — never leave the app stuck in loading
    const safetyTimeout = setTimeout(() => {
      if (!initialDone) { initialDone = true; setLoading(false) }
    }, 5000)

    // Initial session check — runs once on mount
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (initialDone) return
      initialDone = true
      clearTimeout(safetyTimeout)

      if (session?.user) {
        // Don't load profile for a recovery flow — redirect to /reset-password
        if (isRecoveryFlow()) {
          if (window.location.pathname !== '/reset-password') {
            window.location.replace('/reset-password' + window.location.hash)
            return
          }
          setLoading(false)
          return
        }
        // Enforce "remember me" — sign out if the user chose not to persist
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
      if (!initialDone) { initialDone = true; clearTimeout(safetyTimeout); setLoading(false) }
    })

    // Watch for subsequent auth changes (token refresh, OAuth redirect, sign-out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Recovery flow: redirect to /reset-password, never load a profile
      if (event === 'PASSWORD_RECOVERY') {
        if (window.location.pathname !== '/reset-password') {
          window.location.replace('/reset-password')
        }
        return
      }

      // On /reset-password, ignore events that come from the recovery flow itself
      if (window.location.pathname === '/reset-password') {
        if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED') return
      }

      // Skip the INITIAL_SESSION event — handled by getSession() above
      if (event === 'INITIAL_SESSION') return

      if (session?.user) {
        const p = await fetchProfile(session.user.id, session.user.email)
        // Google OAuth succeeded but no profile row — sign out and inform user
        if (!p && event === 'SIGNED_IN') {
          await supabase.auth.signOut()
          setProfile(null)
          window.location.href = '/login?error=account_not_found'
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
      // Set profile AND clear loading — guarantees ProtectedRoute renders the app
      // before navigate('/') is called in LoginPage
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
