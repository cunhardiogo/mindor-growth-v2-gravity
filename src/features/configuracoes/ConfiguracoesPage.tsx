import { Settings } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function ConfiguracoesPage() {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center">
      <Card className="border-border bg-card p-12">
        <CardContent className="flex flex-col items-center gap-4 pt-0">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
            <Settings className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-xl font-bold">Configurações</h3>
          <p className="text-muted-foreground max-w-md text-sm">
            A seção de <strong>Configurações</strong> está sendo preparada para oferecer os melhores insights para o seu negócio.
          </p>
          <span className="text-xs font-bold text-primary uppercase tracking-widest">Em breve</span>
        </CardContent>
      </Card>
    </div>
  );
}
