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
    // Safety valve: never leave the app in a permanent loading state
    const safetyTimeout = setTimeout(() => setLoading(false), 10000)

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // PASSWORD_RECOVERY: redirect to reset page, don't load a profile
      if (event === 'PASSWORD_RECOVERY') {
        if (typeof window !== 'undefined' && window.location.pathname !== '/reset-password') {
          window.location.replace('/reset-password')
        }
        clearTimeout(safetyTimeout)
        setLoading(false)
        return
      }

      // On /reset-password, ignore auth events from the recovery flow
      if (typeof window !== 'undefined' && window.location.pathname === '/reset-password') {
        if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED') {
          clearTimeout(safetyTimeout)
          setLoading(false)
          return
        }
      }

      if (session?.user) {
        // On initial page load, enforce remember-me and detect recovery hash
        if (event === 'INITIAL_SESSION') {
          const hash = typeof window !== 'undefined' ? window.location.hash : ''
          const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
          if (hash.includes('type=recovery') || pathname === '/reset-password') {
            if (pathname !== '/reset-password') {
              window.location.replace('/reset-password' + window.location.hash)
              return
            }
            clearTimeout(safetyTimeout)
            setLoading(false)
            return
          }
          const noRemember = localStorage.getItem('mindor_remember') === 'false'
          const tabAlive = sessionStorage.getItem('mindor_tab') === '1'
          if (noRemember && !tabAlive) {
            await supabase.auth.signOut()
            setProfile(null)
            clearTimeout(safetyTimeout)
            setLoading(false)
            return
          }
        }

        const p = await fetchProfile(session.user.id, session.user.email)
        if (!p && event === 'SIGNED_IN') {
          // OAuth (e.g. Google) succeeded but no profile row exists — sign out and inform user
          await supabase.auth.signOut()
          setProfile(null)
          clearTimeout(safetyTimeout)
          setLoading(false)
          if (typeof window !== 'undefined') {
            window.location.href = '/login?error=account_not_found'
          }
          return
        }
        setProfile(p)
      } else {
        setProfile(null)
      }

      clearTimeout(safetyTimeout)
      setLoading(false)
    })

    return () => { subscription.unsubscribe(); clearTimeout(safetyTimeout) }
  }, [])

  const signIn = async (email: string, password: string, remember = true) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    if (data.user) {
      // Validate profile exists before proceeding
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
      // setProfile and setLoading are handled by onAuthStateChange SIGNED_IN event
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
