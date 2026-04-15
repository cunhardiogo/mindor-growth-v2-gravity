import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { AlertCircle, RefreshCw, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { motion } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

interface ClientRow {
  id: string
  name: string | null
  act_id: string | null
  ig_user_id: string | null
  status: number | null
}

export default function ClientesPage() {
  const { profile } = useAuth();
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = profile?.role === 'admin';

  const loadClients = async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('clients')
      .select('*')
      .order('name');

    if (err) {
      setError(err.message);
    } else {
      setClients(data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isAdmin) loadClients();
    else setLoading(false);
  }, [isAdmin]);

  // Guard: admin only (after hooks to respect rules-of-hooks)
  if (profile && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="animate-pulse bg-muted rounded-xl h-16" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <Card className="border-red-500/20 bg-red-500/5">
          <CardContent className="p-6 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <p className="text-sm text-red-500">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-normal font-space">Total de Clientes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-normal font-space">{clients.length}</div>
              <p className="text-sm text-muted-foreground font-bold">Cadastros ativos</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.05 }}>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-normal font-space">Com Meta Ads</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-normal font-space">
                {clients.filter(c => c.act_id).length}
              </div>
              <p className="text-sm text-muted-foreground font-bold">Contas conectadas</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-normal font-space">Com Instagram</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-normal font-space">
                {clients.filter(c => c.ig_user_id).length}
              </div>
              <p className="text-sm text-muted-foreground font-bold">Contas conectadas</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Table */}
      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-normal font-space flex items-center gap-2">
            <Users className="w-5 h-5 text-muted-foreground" />
            Lista de Clientes
          </CardTitle>
          <Button onClick={loadClients} variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs font-bold text-muted-foreground uppercase">Nome</TableHead>
                <TableHead className="text-xs font-bold text-muted-foreground uppercase">Meta Ads ID</TableHead>
                <TableHead className="text-xs font-bold text-muted-foreground uppercase">Instagram ID</TableHead>
                <TableHead className="text-xs font-bold text-muted-foreground uppercase">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground text-sm py-8">
                    Nenhum cliente cadastrado.
                  </TableCell>
                </TableRow>
              ) : (
                clients.map((client) => (
                  <TableRow key={client.id} className="hover:bg-muted/50 transition-colors">
                    <TableCell className="font-normal font-space">{client.name ?? '–'}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {client.act_id ? (
                        <span className="truncate max-w-[120px] block">{client.act_id}</span>
                      ) : (
                        <Badge variant="outline" className="text-[9px] border-orange-500/20 text-orange-500">Não configurado</Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {client.ig_user_id ? (
                        <span className="truncate max-w-[120px] block">{client.ig_user_id}</span>
                      ) : (
                        <Badge variant="outline" className="text-[9px] border-orange-500/20 text-orange-500">Não configurado</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-[9px] font-bold border-none ${
                        client.status === 1
                          ? 'bg-green-500/10 text-green-500'
                          : 'bg-orange-500/10 text-orange-500'
                      }`}>
                        {client.status === 1 ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
