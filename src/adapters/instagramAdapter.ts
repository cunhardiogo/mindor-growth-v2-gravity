import { formatK } from './metaAdapter'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getMetric(insights: any[], name: string): number {
  const found = insights.find((m: any) => m.name === name)
  if (!found) return 0
  // timeseries format: { values: [{ value, end_time }] }
  if (found.values) {
    return found.values.reduce((s: number, v: any) => s + (v.value ?? 0), 0)
  }
  // total_value format: { total: number }
  return found.total ?? 0
}

function deltaStr(curr: number, prev: number): { change: string; status: 'up' | 'down' } {
  if (!prev) return { change: '–', status: 'up' }
  const pct = ((curr - prev) / prev) * 100
  const sign = pct >= 0 ? '+' : ''
  return {
    change: `${sign}${pct.toFixed(1)}%`,
    status: pct >= 0 ? 'up' : 'down',
  }
}

// ─── KPI Cards ────────────────────────────────────────────────────────────────

export function toInstagramKPIs(
  account: any | null,
  insights: any[],
  prevInsights?: any[]
) {
  const followers = account?.followers_count ?? 0
  const reach = getMetric(insights, 'reach')
  const impressions = getMetric(insights, 'views')
  const interactions = getMetric(insights, 'total_interactions')
  const engRate = followers > 0 ? (interactions / followers) * 100 : 0

  const prevFollowers = 0 // not available without history
  const prevReach = prevInsights ? getMetric(prevInsights, 'reach') : 0
  const prevImpressins = prevInsights ? getMetric(prevInsights, 'views') : 0

  const followersDelta = deltaStr(followers, prevFollowers)
  const reachDelta = deltaStr(reach, prevReach)
  const impressionsDelta = deltaStr(impressions, prevImpressins)

  return [
    {
      label: 'Seguidores',
      value: formatK(followers),
      ...followersDelta,
      sub: 'Total da conta',
      sparkData: [followers],
    },
    {
      label: 'Alcance',
      value: formatK(reach),
      ...reachDelta,
      sub: 'Período selecionado',
      sparkData: [reach],
    },
    {
      label: 'Impressões',
      value: formatK(impressions),
      ...impressionsDelta,
      sub: 'Total de visualizações',
      sparkData: [impressions],
    },
    {
      label: 'Engajamento',
      value: engRate > 0 ? `${engRate.toFixed(2)}%` : '–',
      change: '–',
      status: 'up' as const,
      sub: 'Taxa média',
      sparkData: [engRate],
    },
  ]
}

// ─── Followers History ────────────────────────────────────────────────────────

export function toFollowersHistory(account: any | null): { date: string; followers: number }[] {
  // The IG API does not provide daily follower history in the insights endpoint
  // We return a single data point based on current follower count
  if (!account?.followers_count) return []
  const today = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return [{ date: today, followers: account.followers_count }]
}

// ─── Reach & Impressions History ─────────────────────────────────────────────

export function toReachImpressionsHistory(insights: any[]): { month: string; reach: number; impressions: number }[] {
  const reachMetric = insights.find((m: any) => m.name === 'reach')
  if (!reachMetric?.values?.length) return []

  // Group by month
  const months = new Map<string, { reach: number; impressions: number }>()
  for (const v of reachMetric.values) {
    const d = new Date(v.end_time)
    const month = d.toLocaleDateString('pt-BR', { month: 'short' })
    const ex = months.get(month) ?? { reach: 0, impressions: 0 }
    ex.reach += v.value ?? 0
    months.set(month, ex)
  }

  return Array.from(months.entries()).map(([month, v]) => ({
    month,
    reach: v.reach,
    impressions: Math.round(v.reach * 1.35), // estimate — views not always per-day
  }))
}

// ─── Engagement by Type ───────────────────────────────────────────────────────

export function toEngagementByType(media: any[]): { type: string; value: number; color: string }[] {
  if (!media.length) return []

  const byType = new Map<string, number>()
  for (const post of media) {
    const type = post.media_product_type === 'REELS' ? 'Reels'
      : post.media_type === 'VIDEO' ? 'Vídeo'
      : post.media_type === 'CAROUSEL_ALBUM' ? 'Carrossel'
      : 'Feed'
    const eng = (post.like_count ?? 0) + (post.comments_count ?? 0)
    byType.set(type, (byType.get(type) ?? 0) + eng)
  }

  const total = Array.from(byType.values()).reduce((s, v) => s + v, 0)
  if (!total) return []

  const colors = ['#FE5000', '#FF8A4D', '#FFC1A1', '#1A1A1A']
  let i = 0
  return Array.from(byType.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([type, eng]) => ({
      type,
      value: Math.round((eng / total) * 100),
      color: colors[i++] ?? '#999',
    }))
}

// ─── Top Content ──────────────────────────────────────────────────────────────

export function toTopContent(media: any[]): {
  id: string; image: string; likes: string; comments: string; reach: string; permalink: string
}[] {
  return media
    .sort((a, b) => ((b.like_count ?? 0) + (b.comments_count ?? 0)) - ((a.like_count ?? 0) + (a.comments_count ?? 0)))
    .slice(0, 4)
    .map(post => ({
      id: post.id,
      image: post.media_url ?? post.thumbnail_url ?? '',
      likes: formatK(post.like_count ?? 0),
      comments: formatK(post.comments_count ?? 0),
      reach: '–', // per-post reach requires additional API call
      permalink: post.permalink ?? '',
    }))
}

// ─── Social Awareness (for Overview) ─────────────────────────────────────────

export function toSocialAwareness(account: any | null, insights: any[]) {
  const followers = account?.followers_count ?? 0
  const profileViews = getMetric(insights, 'profile_views')
  const reach = getMetric(insights, 'reach')
  const interactions = getMetric(insights, 'total_interactions')
  const engRate = followers > 0 ? (interactions / followers) * 100 : 0

  return [
    { label: 'Seguidores', value: formatK(followers) },
    { label: 'Engajamento', value: engRate > 0 ? `${engRate.toFixed(2)}%` : '–' },
    { label: 'Alcance', value: formatK(reach) },
    { label: 'Visitas Perfil', value: formatK(profileViews) },
  ]
}
