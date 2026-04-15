// Vercel serverless function — proxies /asaas-api/* → https://api.asaas.com/v3/*
// API key stays server-side; never exposed to the browser bundle.

import { verifyAuth } from '../_lib/auth.js'

export const config = {
  api: { bodyParser: { sizeLimit: '1mb' } },
}

export default async function handler(req, res) {
  const auth = await verifyAuth(req, ['admin'])
  if (!auth.ok) {
    return res.status(auth.status || 401).json({ error: auth.error || 'Unauthorized' })
  }

  const apiKey = process.env.ASAAS_API_KEY || process.env.VITE_ASAAS_API_KEY || ''

  // req.query.path = ['payments'] or ['customers', 'cus_xxx']
  const segments = Array.isArray(req.query.path)
    ? req.query.path
    : [req.query.path].filter(Boolean)
  const path = '/' + segments.join('/')

  // Rebuild query string without the injected 'path' param
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(req.query)) {
    if (k === 'path') continue
    if (Array.isArray(v)) v.forEach(val => params.append(k, val))
    else params.append(k, v)
  }
  const qs = params.toString() ? '?' + params.toString() : ''

  const url = `https://api.asaas.com/v3${path}${qs}`

  const hasBody = ['POST', 'PUT', 'PATCH'].includes(req.method)

  try {
    const proxyRes = await fetch(url, {
      method: req.method,
      headers: {
        'access_token': apiKey,
        'Content-Type': 'application/json',
        'User-Agent': 'growth-portal/1.0',
      },
      body: hasBody ? JSON.stringify(req.body) : undefined,
    })

    const data = await proxyRes.json().catch(() => ({}))
    res.status(proxyRes.status).json(data)
  } catch (err) {
    res.status(502).json({ error: 'Proxy error', detail: err.message })
  }
}
