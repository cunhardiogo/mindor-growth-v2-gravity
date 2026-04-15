import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  FileText,
  BarChart3,
  Settings,
  Search,
  Bell,
  ChevronDown,
  Sun,
  Moon,
  Users,
  Target,
  Instagram,
  User,
  Zap,
  LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';
import OverviewPage from '../../features/overview/OverviewPage';
import MarketingPage from '../../features/marketing/MarketingPage';
import InstagramPage from '../../features/instagram/InstagramPage';
import FinanceiroPage from '../../features/financeiro/FinanceiroPage';
import FaturamentoPage from '../../features/faturamento/FaturamentoPage';
import MetasPage from '../../features/metas/MetasPage';
import TimelinePage from '../../features/timeline/TimelinePage';
import ClientesPage from '../../features/clientes/ClientesPage';
import ConfiguracoesPage from '../../features/configuracoes/ConfiguracoesPage';

const navItemsAll = [
  { name: 'Visão Geral',   slug: '/',             icon: LayoutDashboard, adminOnly: false },
  { name: 'Faturamento',   slug: '/faturamento',  icon: Wallet,          adminOnly: false },
  { name: 'Marketing',     slug: '/marketing',    icon: Users,           adminOnly: false },
  { name: 'Instagram',     slug: '/instagram',    icon: Instagram,       adminOnly: false },
  { name: 'Metas',         slug: '/metas',        icon: Target,          adminOnly: false },
  { name: 'Linha do Tempo',slug: '/timeline',     icon: BarChart3,       adminOnly: false },
  { name: 'Financeiro',    slug: '/financeiro',   icon: FileText,        adminOnly: true  },
  { name: 'Clientes',      slug: '/clientes',     icon: User,            adminOnly: true  },
];

const bottomItems = [
  { name: 'Configurações', slug: '/configuracoes', icon: Settings },
];

function renderPage(slug: string) {
  switch (slug) {
    case '/':              return <OverviewPage />;
    case '/marketing':     return <MarketingPage />;
    case '/faturamento':   return <FaturamentoPage />;
    case '/instagram':     return <InstagramPage />;
    case '/clientes':      return <ClientesPage />;
    case '/financeiro':    return <FinanceiroPage />;
    case '/metas':         return <MetasPage />;
    case '/timeline':      return <TimelinePage />;
    case '/configuracoes': return <ConfiguracoesPage />;
    default:               return <OverviewPage />;
  }
}

export default function AppShell() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = profile?.role === 'admin';
  const navItems = navItemsAll.filter(item => !item.adminOnly || isAdmin);

  // Enforce role-based URL guard: client accessing admin route → redirect to /
  useEffect(() => {
    const adminSlugs = navItemsAll.filter(i => i.adminOnly).map(i => i.slug);
    if (!isAdmin && adminSlugs.includes(location.pathname)) {
      navigate('/', { replace: true });
    }
  }, [location.pathname, isAdmin, navigate]);

  const currentSlug = location.pathname === '' ? '/' : location.pathname;
  const activeItem = [...navItemsAll, ...bottomItems].find(i => i.slug === currentSlug);
  const activeTab = activeItem?.name ?? 'Visão Geral';

  const [isDarkMode, setIsDarkMode] = useState(false);
  const userName = profile?.full_name ?? profile?.email ?? 'Usuário';

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  return (
    <div className="flex h-screen bg-background text-foreground font-sans transition-colors duration-300">
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="w-64 bg-card border-r border-border flex flex-col p-6 hidden md:flex"
      >
        <div className="flex items-center gap-2 mb-10">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Zap className="text-white w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">Mindor</span>
        </div>

        <div className="flex items-center gap-3 p-3 bg-muted rounded-xl mb-8">
          <Avatar className="w-10 h-10 border-2 border-background shadow-sm">
            <AvatarImage src="https://picsum.photos/seed/mindor/100/100" />
            <AvatarFallback>{userName.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="text-sm font-semibold">{userName}</span>
            <span className="text-xs text-muted-foreground">{isAdmin ? 'Admin' : 'Cliente'}</span>
          </div>
          <ChevronDown className="w-4 h-4 ml-auto text-muted-foreground" />
        </div>

        <nav className="flex-1 space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-4 ml-3">Growth Menu</p>
          {navItems.map((item, idx) => (
            <motion.button
              key={item.name}
              initial={{ x: -10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 + idx * 0.05 }}
              onClick={() => navigate(item.slug)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                currentSlug === item.slug
                ? 'bg-primary text-white shadow-lg shadow-primary/20'
                : 'text-muted-foreground hover:bg-muted hover:text-primary'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </motion.button>
          ))}
        </nav>

        <div className="mt-auto space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-4 ml-3">Configurações</p>
          {bottomItems.map((item) => (
            <button
              key={item.name}
              onClick={() => navigate(item.slug)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                currentSlug === item.slug
                ? 'bg-primary text-white shadow-lg shadow-primary/20'
                : 'text-muted-foreground hover:bg-muted hover:text-primary'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </button>
          ))}
          <button
            onClick={async () => { await signOut(); navigate('/login', { replace: true }); }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-muted-foreground hover:bg-muted hover:text-destructive"
          >
            <LogOut className="w-5 h-5" />
            Sair
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8 pt-20 md:pt-24">
        {/* Header */}
        <motion.header
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-4"
        >
          <div>
            <p className="text-sm font-bold text-primary uppercase tracking-widest mb-1">Empresas que crescem não improvisam. Operam com sistema.</p>
            <h1 className="text-4xl font-space font-normal">{activeTab === 'Visão Geral' ? `Boa Tarde, ${userName}` : activeTab}</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar métricas..."
                className="pl-10 bg-card border-border rounded-xl h-11 focus-visible:ring-primary"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleDarkMode}
              className="rounded-xl h-11 w-11 border-border bg-card"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            <Button variant="outline" size="icon" className="rounded-xl h-11 w-11 border-border bg-card relative">
              <Bell className="w-5 h-5 text-muted-foreground" />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-primary rounded-full border-2 border-background" />
            </Button>
            <Avatar className="w-11 h-11 border-2 border-background shadow-sm">
              <AvatarImage src="https://picsum.photos/seed/profile/100/100" />
              <AvatarFallback>MN</AvatarFallback>
            </Avatar>
          </div>
        </motion.header>

        {/* Page Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {renderPage(currentSlug)}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
