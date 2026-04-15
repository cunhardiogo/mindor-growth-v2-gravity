import { useState, useEffect, useCallback } from 'react'
import {
  fetchInstagramInsights,
  fetchInstagramAccount,
  fetchInstagramMedia,
  fetchInstagramDemographics,
} from '../lib/metaApi'

interface Params {
  instagramId: string | null
  datePreset?: string | null
  since?: string | null
  until?: string | null
}

export function useInstagramInsightsLive({ instagramId, datePreset, since, until }: Params) {
  const [insights, setInsights] = useState<any[]>([])
  const [account, setAccount] = useState<any>(null)
  const [media, setMedia] = useState<any[]>([])
  const [demographics, setDemographics] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!instagramId) return
    setLoading(true)
    setError(null)
    try {
      const [insightsData, accountData, mediaData, demographicsData] = await Promise.all([
        fetchInstagramInsights({ instagramId, datePreset, since, until }),
        fetchInstagramAccount({ instagramId }),
        fetchInstagramMedia({ instagramId, limit: 12 }),
        fetchInstagramDemographics({ instagramId }),
      ])
      setInsights(insightsData)
      setAccount(accountData)
      setMedia(mediaData)
      setDemographics(demographicsData)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [instagramId, datePreset, since, until])

  useEffect(() => { load() }, [load])

  return { insights, account, media, demographics, loading, error, refetch: load }
}
