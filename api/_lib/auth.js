// Shared auth helper for Vercel serverless functions.
// Validates a Supabase JWT from the Authorization header and checks role.
// Returns profile fields needed for ownership validation.
//
// Schema expected (matches frontend AuthContext):
//   profiles { id uuid PK (=auth.users.id), role text, client_id uuid FK -> clients.id, full_name text }
//   clients  { id uuid PK, name text, slug text, act_id text, ig_user_id text, ig_page_id text, status int }
//
// Returned `profile.adAccountId` / `profile.instagramId` are resolved from the joined client row
// so downstream ownership checks (meta/insights, meta/ig) can compare directly.

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

export async function verifyAuth(req, allowedRoles = ['admin']) {
  try {
    const header = req.headers.authorization || req.headers.Authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!token) {
      return { ok: false, status: 401, error: 'Missing Authorization bearer token' }
    }

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_KEY) {
      return { ok: false, status: 500, error: 'Supabase env vars not configured (need VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY)' }
    }

    // Validate JWT via anon client
    const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    const { data: userData, error: userErr } = await anon.auth.getUser(token)
    if (userErr || !userData?.user) {
      return { ok: false, status: 401, error: 'Invalid or expired token' }
    }
    const user = userData.user

    // Fetch role + linked client via service client (bypasses RLS for read-only lookup)
    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: profile, error: profErr } = await adminClient
      .from('profiles')
      .select('id, role, client_id')
      .eq('id', user.id)
      .single()

    if (profErr || !profile) {
      return { ok: false, status: 401, error: 'Profile not found' }
    }
    if (!allowedRoles.includes(profile.role)) {
      return { ok: false, status: 403, error: 'Insufficient privileges' }
    }

    // Resolve ownership IDs from the linked client (for clients only — admins skip ownership)
    let adAccountId = null
    let instagramId = null
    if (profile.role === 'client' && profile.client_id) {
      const { data: client } = await adminClient
        .from('clients')
        .select('act_id, ig_user_id')
        .eq('id', profile.client_id)
        .single()
      adAccountId = client?.act_id ?? null
      instagramId = client?.ig_user_id ?? null
    }

    return {
      ok: true,
      user,
      role: profile.role,
      profile: { role: profile.role, client_id: profile.client_id, adAccountId, instagramId },
    }
  } catch (e) {
    return { ok: false, status: 401, error: e.message || 'Auth error' }
  }
}
