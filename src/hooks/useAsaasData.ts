import { useState, useEffect, useCallback } from 'react'
import { asaas } from '../lib/asaas'
import { useAuth } from '../contexts/AuthContext'
import type { AsaasBalance, AsaasPayment, AsaasSubscription, AsaasTransaction, AsaasCustomer } from '../lib/asaas'

interface AsaasData {
  balance: AsaasBalance | null
  payments: AsaasPayment[]
  subscriptions: AsaasSubscription[]
  transactions: AsaasTransaction[]
  customers: AsaasCustomer[]
  customerMap: Map<string, string>
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useAsaasData(): AsaasData {
  const { profile } = useAuth()
  const [balance, setBalance] = useState<AsaasBalance | null>(null)
  const [payments, setPayments] = useState<AsaasPayment[]>([])
  const [subscriptions, setSubscriptions] = useState<AsaasSubscription[]>([])
  const [transactions, setTransactions] = useState<AsaasTransaction[]>([])
  const [customers, setCustomers] = useState<AsaasCustomer[]>([])
  const [customerMap, setCustomerMap] = useState<Map<string, string>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!profile || profile.role !== 'admin') {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const failures: string[] = []

    async function safeFetch<T>(fn: () => Promise<T>, fallback: T, label: string): Promise<T> {
      try { return await fn() }
      catch (e: any) { failures.push(`${label}: ${e?.message ?? 'erro'}`); return fallback }
    }

    const empty = { data: [] } as any
    const [balRes, payRes, subRes, txRes, custRes] = await Promise.all([
      safeFetch(() => asaas.finance.balance(), null, 'Saldo'),
      safeFetch(() => asaas.payments.list({ limit: '100' }), empty, 'Cobranças'),
      safeFetch(() => asaas.subscriptions.list({ limit: '100' }), empty, 'Assinaturas'),
      safeFetch(() => asaas.finance.transactions({ limit: '100' }), empty, 'Extrato'),
      safeFetch(() => asaas.customers.list({ limit: '100' }), empty, 'Clientes'),
    ])

    const custList: AsaasCustomer[] = (custRes as any)?.data ?? []
    const map = new Map<string, string>()
    for (const c of custList) map.set(c.id, c.name)

    setBalance(balRes)
    setPayments((payRes as any)?.data ?? [])
    setSubscriptions((subRes as any)?.data ?? [])
    setTransactions((txRes as any)?.data ?? [])
    setCustomers(custList)
    setCustomerMap(map)
    if (failures.length) setError('Falha em: ' + failures.join(' | '))
    setLoading(false)
  }, [profile?.id, profile?.role])

  useEffect(() => {
    load()
  }, [load])

  return { balance, payments, subscriptions, transactions, customers, customerMap, loading, error, refresh: load }
}
