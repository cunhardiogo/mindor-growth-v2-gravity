import {
  Instagram,
  Plus,
  TrendingUp,
  MousePointer2,
  Zap,
  AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { motion } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';
import { useInstagramInsightsLive } from '../../hooks/useInstagramInsightsLive';
import {
  toInstagramKPIs,
  toFollowersHistory,
  toReachImpressionsHistory,
  toEngagementByType,
  toTopContent,
} from '../../adapters/instagramAdapter';

function ErrorCard({ message }: { message: string }) {
  return (
    <Card className="border-red-500/20 bg-red-500/5">
      <CardContent className="p-6 flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
        <p className="text-sm text-red-500">{message}</p>
      </CardContent>
    </Card>
  );
}

export default function InstagramPage() {
  const { profile } = useAuth();

  // Ownership: client always uses their own ig_user_id from profile.client
  const instagramId = profile?.client?.ig_user_id ?? null;

  const { insights, account, media, loading, error } = useInstagramInsightsLive({
    instagramId,
    datePreset: 'last_30d',
  });

  const kpis = toInstagramKPIs(account, insights);
  const followersHistory = toFollowersHistory(account);
  const reachHistory = toReachImpressionsHistory(insights);
  const engagementByType = toEngagementByType(media);
  const topContent = toTopContent(media);

  return (
    <div className="space-y-8">
      {/* Header Superior Instagram */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 flex items-center justify-center shadow-lg shadow-red-500/20">
              <Instagram className="text-white w-6 h-6" />
            </div>
            <h2 className="text-2xl font-normal font-space">Instagram Insights</h2>
          </div>
          <p className="text-sm text-muted-foreground">Performance orgânica e engajamento da comunidade</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="bg-card border-border px-4 py-2 rounded-full flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Live Sync</span>
          </Badge>
          <Button className="bg-primary text-white rounded-full px-6 shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" />
            Novo Post
          </Button>
        </div>
      </div>

      {!instagramId && (
        <ErrorCard message="Instagram não configurado neste perfil. Contate o administrador." />
      )}

      {error && <ErrorCard message={error} />}

      {/* KPIs (TOPO) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse bg-muted rounded-xl h-36" />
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
              <Card className="bg-card border-border shadow-sm hover:border-primary/30 transition-all duration-500 overflow-hidden group">
                <CardContent className="p-6 relative">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1">{kpi.label}</p>
                      <p className="text-4xl font-normal font-space tracking-tight">{kpi.value}</p>
                    </div>
                    <Badge className={`text-xs border-none px-2 py-0.5 rounded-full ${kpi.status === 'up' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                      {kpi.change}
                    </Badge>
                  </div>

                  {/* Mini sparkline placeholder */}
                  <div className="h-12 w-full mt-2 bg-muted/30 rounded" />
                  <p className="text-xs text-muted-foreground mt-3 font-medium opacity-70">{kpi.sub}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </div>

      {/* Gráficos Principais */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Gráfico de Seguidores */}
        <motion.div
          className="lg:col-span-7"
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="h-full border-border bg-card shadow-sm overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 pb-4">
              <div>
                <CardTitle className="text-lg font-normal font-space">Evolução de Seguidores</CardTitle>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Crescimento orgânico</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary shadow-[0_0_10px_#FE5000]" />
                <span className="text-xs font-bold uppercase">Glow Mode</span>
              </div>
            </CardHeader>
            <CardContent className="h-[350px] pt-8">
              {loading ? (
                <div className="animate-pulse bg-muted rounded-xl h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={followersHistory}>
                    <defs>
                      <linearGradient id="colorFollowers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FE5000" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#FE5000" stopOpacity={0}/>
                      </linearGradient>
                      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="3" result="blur" />
                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                      </filter>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.2} />
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                      domain={['dataMin - 100', 'dataMax + 100']}
                    />
                    <Tooltip
                      cursor={{ stroke: '#FE5000', strokeWidth: 1 }}
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-card border border-border p-3 rounded-xl shadow-2xl backdrop-blur-md bg-opacity-80">
                              <p className="text-xs font-bold text-muted-foreground uppercase mb-1">{label}</p>
                              <p className="text-xl font-normal font-space text-primary">{(payload[0].value as number).toLocaleString()} <span className="text-xs font-normal text-foreground">Seguidores</span></p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="followers"
                      stroke="#FE5000"
                      strokeWidth={4}
                      fillOpacity={1}
                      fill="url(#colorFollowers)"
                      filter="url(#glow)"
                      activeDot={{ r: 8, fill: '#FE5000', stroke: '#fff', strokeWidth: 3 }}
                      animationDuration={2500}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Gráfico de Alcance & Impressões */}
        <motion.div
          className="lg:col-span-5"
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="h-full border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-lg font-normal font-space">Alcance vs Impressões</CardTitle>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Visualizações por mês</p>
            </CardHeader>
            <CardContent className="h-[350px] pt-8">
              {loading ? (
                <div className="animate-pulse bg-muted rounded-xl h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={reachHistory}>
                    <defs>
                      <linearGradient id="colorReach" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FE5000" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="#FE5000" stopOpacity={0.1}/>
                      </linearGradient>
                      <linearGradient id="colorImpressions" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FF8A4D" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#FF8A4D" stopOpacity={0.05}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.2} />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} tickFormatter={(v) => `${v/1000}k`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '12px' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="impressions"
                      stackId="1"
                      stroke="#FF8A4D"
                      fill="url(#colorImpressions)"
                      strokeWidth={2}
                      animationDuration={2000}
                      name="Impressões"
                    />
                    <Area
                      type="monotone"
                      dataKey="reach"
                      stackId="2"
                      stroke="#FE5000"
                      fill="url(#colorReach)"
                      strokeWidth={3}
                      animationDuration={2000}
                      name="Alcance"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Engajamento e Top Conteúdo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Engajamento por Formato */}
        <motion.div
          className="lg:col-span-4"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="h-full border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-normal font-space">Engajamento por Formato</CardTitle>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Distribuição de interação</p>
            </CardHeader>
            <CardContent className="space-y-6 py-4">
              {loading ? (
                <div className="animate-pulse bg-muted rounded-xl h-40" />
              ) : engagementByType.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Sem posts no período.</p>
              ) : (
                engagementByType.map((item, idx) => (
                  <div key={item.type} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-sm font-normal font-sans">{item.type}</span>
                      </div>
                      <span className="text-sm font-bold text-primary">{item.value}%</span>
                    </div>
                    <div className="h-3 w-full bg-muted rounded-full overflow-hidden relative">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.value}%` }}
                        transition={{ duration: 1.5, delay: 0.8 + idx * 0.1, ease: "easeOut" }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                ))
              )}

              <div className="mt-8 p-4 rounded-2xl bg-primary/5 border border-primary/10">
                <div className="flex items-center gap-2 text-primary mb-2">
                  <Zap className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-widest">Dica da IA</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Analise quais formatos geram mais interações e priorize a produção desse tipo de conteúdo.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Top Conteúdo */}
        <motion.div
          className="lg:col-span-8"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <Card className="h-full border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-normal font-space">Top Conteúdo</CardTitle>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Posts com melhor performance</p>
              </div>
              <Button variant="ghost" size="sm" className="text-primary text-xs font-bold uppercase tracking-widest">Ver Todos</Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="animate-pulse bg-muted rounded-xl aspect-square" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {topContent.map((post, idx) => (
                    <motion.a
                      key={post.id}
                      href={post.permalink || undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      whileHover={{ y: -5 }}
                      transition={{ delay: 0.8 + idx * 0.1 }}
                      className="group relative aspect-square rounded-xl overflow-hidden cursor-pointer shadow-lg block"
                    >
                      {post.image ? (
                        <img
                          src={post.image}
                          alt={`Post ${idx + 1}`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full bg-muted flex items-center justify-center">
                          <span className="text-xs text-muted-foreground">Sem imagem</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 backdrop-blur-[2px]">
                        <div className="flex items-center gap-4">
                          <div className="flex flex-col items-center">
                            <TrendingUp className="w-4 h-4 text-primary mb-1" />
                            <span className="text-xs font-normal font-space text-white">{post.reach}</span>
                          </div>
                          <div className="flex flex-col items-center">
                            <MousePointer2 className="w-4 h-4 text-primary mb-1" />
                            <span className="text-xs font-normal font-space text-white">{post.likes}</span>
                          </div>
                        </div>
                        <Badge className="bg-primary text-white border-none text-[10px] font-bold font-sans uppercase">Ver Insights</Badge>
                      </div>
                    </motion.a>
                  ))}

                  {topContent.length === 0 && (
                    <div className="col-span-4 flex flex-col items-center justify-center py-12 text-center">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                        className="w-12 h-12 border-2 border-dashed border-primary/30 rounded-full mb-4"
                      />
                      <p className="text-sm font-bold text-muted-foreground">Nenhum post encontrado.</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
