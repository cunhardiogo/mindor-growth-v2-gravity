import { useState, useEffect, useCallback, useRef } from 'react'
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
  const isCancelledRef = useRef(false)

  const load = useCallback(async () => {
    if (!instagramId) return
    isCancelledRef.current = false
    setLoading(true)
    setError(null)
    try {
      const [insightsData, accountData, mediaData, demographicsData] = await Promise.all([
        fetchInstagramInsights({ instagramId, datePreset, since, until }),
        fetchInstagramAccount({ instagramId }),
        fetchInstagramMedia({ instagramId, limit: 12 }),
        fetchInstagramDemographics({ instagramId }),
      ])
      if (isCancelledRef.current) return
      setInsights(insightsData)
      setAccount(accountData)
      setMedia(mediaData)
      setDemographics(demographicsData)
    } catch (err: any) {
      if (isCancelledRef.current) return
      console.error('[useInstagramInsightsLive]', err)
      setError('Não foi possível carregar os dados do Instagram.')
    } finally {
      if (!isCancelledRef.current) setLoading(false)
    }
  }, [instagramId, datePreset, since, until])

  useEffect(() => {
    load()
    return () => { isCancelledRef.current = true }
  }, [load])

  return { insights, account, media, demographics, loading, error, refetch: load }
}
