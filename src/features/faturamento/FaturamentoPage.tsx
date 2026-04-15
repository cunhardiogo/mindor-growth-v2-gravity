import { useState, useMemo } from 'react';
import {
  TrendingUp,
  Target,
  Users,
  Eye,
  BarChart3,
  Plus
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { motion } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';
import { useMetaInsightsLive } from '../../hooks/useMetaInsightsLive';
import { useAsaasData } from '../../hooks/useAsaasData';
import { toBillingHistory } from '../../adapters/asaasAdapter';
import { toOverviewKPIs, toSecondaryKPIs } from '../../adapters/metaAdapter';

type Period = '30d' | '6m' | 'year'

function filterByPeriod<T extends { dueDate?: string; paymentDate?: string; dateCreated?: string }>(
  items: T[],
  period: Period,
): T[] {
  const now = new Date()
  const cutoff = new Date()
  if (period === '30d') cutoff.setDate(now.getDate() - 30)
  else if (period === '6m') cutoff.setMonth(now.getMonth() - 6)
  else cutoff.setFullYear(now.getFullYear(), 0, 1)
  return items.filter(p => {
    const d = new Date(p.paymentDate || p.dueDate || p.dateCreated || '')
    return !isNaN(d.getTime()) && d >= cutoff
  })
}

export default function FaturamentoPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const [period, setPeriod] = useState<Period>('6m');

  const { data: metaData, loading: metaLoading } = useMetaInsightsLive({
    accountId: profile?.client?.act_id ?? null,
    level: 'account',
    datePreset: 'last_30d',
  });

  const { payments: rawPayments, loading: asaasLoading } = useAsaasData();

  const loading = isAdmin ? asaasLoading : metaLoading;

  // Filter out cancelled/refunded and apply period
  const payments = useMemo(() => {
    const active = (rawPayments ?? []).filter(
      (p: any) => !['CANCELLED', 'REFUNDED', 'CHARGEBACK'].includes((p.status ?? '').toUpperCase())
    )
    return filterByPeriod(active, period)
  }, [rawPayments, period])

  // Build billing history
  const billingHistoryData = useMemo(() => isAdmin
    ? toBillingHistory(payments)
    : (() => {
        // For client: use meta timeseries spend by month
        const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
        const months = new Map<string, number>()
        for (const row of metaData) {
          const d = new Date(row.date_start)
          const key = MONTH_NAMES[d.getMonth()]
          months.set(key, (months.get(key) ?? 0) + parseFloat(row.spend || '0'))
        }
        return Array.from(months.entries()).map(([month, investimento]) => ({
          month,
          receita: 0,
          investimento: Math.round(investimento),
        }))
      })(), [isAdmin, payments, metaData])

  const kpis = toOverviewKPIs(metaData)
  const secondary = toSecondaryKPIs(metaData)

  const secondaryIcons = [TrendingUp, Target, Users, Eye]

  return (
    <div className="space-y-6">
      {/* Header Superior */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-normal font-space">Faturamento</h2>
          <p className="text-base text-muted-foreground">Acompanhe a saúde financeira e o ROI do seu negócio.</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger className="w-[180px] bg-card border-border">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30d">Últimos 30 dias</SelectItem>
              <SelectItem value="6m">Últimos 6 meses</SelectItem>
              <SelectItem value="year">Este ano</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" className="border-border bg-card">
            <Plus className="w-4 h-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* KPIs (TOPO) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse bg-muted rounded-xl h-28" />
          ))
        ) : (
          kpis.map((kpi, idx) => (
            <motion.div
              key={kpi.label}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Card className="bg-card border-[#FE5000]/20 border shadow-sm hover:shadow-md transition-all duration-300">
                <CardContent className="p-6">
                  <p className="text-xs font-bold text-muted-foreground uppercase mb-2">{kpi.label}</p>
                  <p className="text-4xl font-normal font-space text-foreground mb-1">{kpi.value}</p>
                  <p className="text-xs text-muted-foreground">{kpi.change}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </div>

      {/* Gráfico Central e Breakdown Lateral */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <motion.div
          className="lg:col-span-8"
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="h-full border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-normal font-space">
                {isAdmin ? 'Receita vs Investimento — 6 meses' : 'Investimento em Anúncios — Mensal'}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[350px] pt-4">
              {loading ? (
                <div className="animate-pulse bg-muted rounded-xl h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={billingHistoryData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: 'var(--muted-foreground)', fontWeight: 500 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: 'var(--muted-foreground)', fontWeight: 500 }}
                      tickFormatter={(value) => `R$ ${value/1000}k`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        border: '1px solid var(--border)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}
                    />
                    <Legend verticalAlign="top" align="right" height={36} iconType="circle" />
                    {isAdmin && (
                      <Line
                        type="monotone"
                        dataKey="receita"
                        name="Receita"
                        stroke="#22c55e"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#22c55e', strokeWidth: 2, stroke: 'var(--card)' }}
                        activeDot={{ r: 6, strokeWidth: 0 }}
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="investimento"
                      name="Investimento"
                      stroke="#FE5000"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#FE5000', strokeWidth: 2, stroke: 'var(--card)' }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          className="lg:col-span-4"
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="h-full border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-normal font-space">Investimento por Campanha</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center h-[350px] text-center p-6">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4 opacity-50">
                <BarChart3 className="w-8 h-8 text-muted-foreground" />
              </div>
              <p className="text-base font-bold text-muted-foreground">Detalhamento por campanha</p>
              <p className="text-xs text-muted-foreground mt-2">Acesse a aba Marketing para ver o breakdown completo por campanha.</p>
              <Button variant="outline" size="sm" className="mt-6 border-primary/20 text-primary hover:bg-primary/10">
                Ver Marketing
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Performance Inferior */}
      <div className="space-y-4">
        <h3 className="text-lg font-normal font-space">Retorno sobre investimento</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-muted rounded-xl h-20" />
            ))
          ) : (
            secondary.slice(0, 4).map((perf, idx) => {
              const Icon = secondaryIcons[idx];
              const colors = ['text-green-500', 'text-orange-500', 'text-primary', 'text-blue-500'];
              return (
                <motion.div
                  key={perf.label}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ y: -2 }}
                  transition={{ delay: 0.6 + idx * 0.1 }}
                >
                  <Card className="bg-card border-border shadow-sm hover:border-primary/30 transition-all">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="p-2 rounded-lg bg-muted">
                        <Icon className={`w-4 h-4 ${colors[idx]}`} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-muted-foreground uppercase">{perf.label}</p>
                        <p className="text-xl font-normal font-space">{perf.value}</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
