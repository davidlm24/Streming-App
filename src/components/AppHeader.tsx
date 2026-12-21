import { useState } from 'react';
import { CalendarDays, CreditCard, LayoutDashboard, LogOut, Radio, Settings, Shield, Share2, UserRound } from 'lucide-react';
import { PwStreamLogo } from './PwStreamLogo';
import { ItemDaNavegacao } from './ui/ItemDaNavegacao';
import { Menu, type ItemDeMenu } from './ui/Menu';
import { Pilula, type TomDaPilula } from './ui/Pilula';
import { PularParaOConteudo } from './ui/PularParaOConteudo';

export type VisaoDoApp =
  | 'dashboard' | 'channels' | 'webinars' | 'settings'
  | 'studio' | 'super-admin' | 'profile' | 'billing';

interface UsuarioDaCasca {
  name: string;
  email: string;
  plan: string;
  isExpired: boolean;
  trialDays: number;
  photoURL?: string;
  role?: string;
}

interface AppHeaderProps {
  user: UsuarioDaCasca;
  currentView: VisaoDoApp;
  onNavigate: (visao: VisaoDoApp) => void;
  onLogout: () => void;
}

const DESTINOS: { id: VisaoDoApp; rotulo: string; Icone: typeof LayoutDashboard }[] = [
  { id: 'dashboard', rotulo: 'Painel', Icone: LayoutDashboard },
  { id: 'studio', rotulo: 'Estúdio', Icone: Radio },
  { id: 'webinars', rotulo: 'Webinars', Icone: CalendarDays },
  { id: 'channels', rotulo: 'Canais', Icone: Share2 },
  { id: 'settings', rotulo: 'Ajustes', Icone: Settings },
];

/**
 * A situação do plano, que a casca mostra numa pílula em toda tela.
 *
 * O teste grátis dura 30 dias e, quando acaba, o estúdio para de transmitir
 * (PRODUCT.md, Capabilities). Quem vai ao ar precisa saber quanto falta
 * antes de ser bloqueado. Nos mockups v4 a pílula dizia "Fora do ar", mas
 * fora do estúdio isso nunca muda — seria enfeite, não situação.
 */
export function situacaoDoPlano(user: Pick<UsuarioDaCasca, 'plan' | 'isExpired' | 'trialDays'>): {
  tom: TomDaPilula;
  sinal: string;
  texto: string;
} {
  const emTeste = user.plan === 'Free Trial';
  if (user.isExpired) {
    return { tom: 'aviso', sinal: '▲', texto: emTeste ? 'Teste encerrado' : 'Sem plano ativo' };
  }
  if (emTeste) {
    const dias = user.trialDays;
    const texto = `Teste grátis · ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
    return dias <= 3 ? { tom: 'aviso', sinal: '▲', texto } : { tom: 'neutro', sinal: '●', texto };
  }
  return { tom: 'ok', sinal: '●', texto: `Plano ${user.plan}` };
}

/**
 * A casca do app fora do estúdio (sistema v4).
 *
 * No computador, um trilho estreito à esquerda: o logo, os cinco destinos
 * com rótulo sob o ícone e a conta embaixo. No celular, uma barra no topo
 * (logo, plano, conta) e as mesmas cinco abas embaixo, ao alcance do
 * polegar. O estúdio não tem casca: a tela inteira é do palco.
 */
export function AppHeader({ user, currentView, onNavigate, onLogout }: AppHeaderProps) {
  const plano = situacaoDoPlano(user);

  const itensDaConta: ItemDeMenu[] = [
    { rotulo: 'Dados de cadastro', icone: <UserRound size={14} />, onSelect: () => onNavigate('profile') },
    { rotulo: 'Plano e cobrança', icone: <CreditCard size={14} />, onSelect: () => onNavigate('billing') },
  ];
  if (user.role === 'super-admin') {
    itensDaConta.push({ rotulo: 'Administração', icone: <Shield size={14} />, onSelect: () => onNavigate('super-admin') });
  }
  itensDaConta.push({ rotulo: 'Sair', icone: <LogOut size={14} />, onSelect: onLogout });

  const destinos = DESTINOS.map((d) => (
    <ItemDaNavegacao
      key={d.id}
      icone={<d.Icone size={20} strokeWidth={1.75} />}
      rotulo={d.rotulo}
      atual={currentView === d.id}
      onClick={() => onNavigate(d.id)}
    />
  ));

  const conta = (lado: 'cima' | 'baixo', alinhar: 'esquerda' | 'direita') => (
    <Menu
      rotulo={`Conta de ${user.name}`}
      itens={itensDaConta}
      lado={lado}
      alinhar={alinhar}
      classeDoGatilho="flex size-9 items-center justify-center overflow-hidden rounded-full bg-[var(--fill-2)] text-xs font-semibold text-[var(--ink-hi)] transition-[filter] duration-150 hover:brightness-125 cursor-pointer"
      gatilho={<Avatar nome={user.name} foto={user.photoURL} />}
      cabecalho={
        <>
          <p className="truncate text-sm font-medium text-[var(--ink-hi)]">{user.name}</p>
          <p className="truncate text-xs text-[var(--ink-lo)]">{user.email}</p>
        </>
      }
    />
  );

  const pilulaDoPlano = (
    <Pilula tom={plano.tom} sinal={plano.sinal} onClick={() => onNavigate('billing')} rotulo={`${plano.texto}. Ver plano e cobrança`}>
      {plano.texto}
    </Pilula>
  );

  return (
    <>
      <PularParaOConteudo />

      {/* Computador: trilho fixo à esquerda */}
      <nav
        aria-label="Principal"
        className="fixed inset-y-0 left-0 z-[var(--z-sticky)] hidden w-19 flex-col items-center gap-1 border-r border-[var(--line)] bg-[var(--bg)] px-2 pb-4 pt-3 md:flex"
      >
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          aria-label="PwStreamer, painel"
          className="mb-3 flex size-11 items-center justify-center rounded-xl cursor-pointer"
        >
          <PwStreamLogo showText={false} iconSize={30} />
        </button>
        {destinos}
        <div className="mt-auto">{conta('cima', 'esquerda')}</div>
      </nav>

      {/* Computador: a situação do plano no canto de cima, à direita */}
      <div className="absolute right-6 top-4 z-[var(--z-sticky)] hidden md:block">{pilulaDoPlano}</div>

      {/* Celular: barra no topo */}
      <header className="sticky top-0 z-[var(--z-sticky)] flex h-14 items-center gap-3 border-b border-[var(--line)] bg-[var(--bg)] px-4 md:hidden">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          aria-label="PwStreamer, painel"
          className="-ml-1.5 flex size-11 items-center justify-center rounded-xl cursor-pointer"
        >
          <PwStreamLogo showText={false} iconSize={28} />
        </button>
        <div className="ml-auto">{pilulaDoPlano}</div>
        {conta('baixo', 'direita')}
      </header>

      {/* Celular: abas embaixo, ao alcance do polegar */}
      <nav
        id="barra-de-abas"
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-[var(--z-sticky)] grid grid-cols-5 gap-1 border-t border-[var(--line)] bg-[var(--bg)] px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden"
      >
        {destinos}
      </nav>
    </>
  );
}

function Avatar({ nome, foto }: { nome: string; foto?: string }) {
  const [falhou, setFalhou] = useState(false);
  if (foto && !falhou) {
    return <img src={foto} alt="" referrerPolicy="no-referrer" onError={() => setFalhou(true)} className="size-full object-cover" />;
  }
  const iniciais = nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join('');
  return <span aria-hidden="true">{iniciais || '?'}</span>;
}
