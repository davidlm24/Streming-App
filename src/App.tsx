import { AcaoDeTexto } from './components/ui/AcaoDeTexto';
import { apiFetch } from './lib/apiFetch';
import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { AppHeader, situacaoDoPlano, type VisaoDoApp } from './components/AppHeader';
import type { MudancaNoCanal, SituacaoDoCanal } from './components/CanaisPagina';
import { rotuloDoHorario } from './lib/horario';
import { AuthAndPricing } from './components/AuthAndPricing';
import { ContaIndisponivel } from './components/ContaIndisponivel';
import { PaginaNaoEncontrada, enderecoConhecido } from './components/PaginaNaoEncontrada';
import { desligarEntradaAutomatica, entrarSozinho } from './lib/loginDeDesenvolvimento';

import { Destination, Comment } from './types';
import { INITIAL_DESTINATIONS, INITIAL_COMMENTS } from './data';
import { LegalModal } from './components/LegalModals';
import { useToast } from './components/ui/Toast';
import { limiteDeCanaisLigados, getPlan } from './lib/plans';
import { cabeLigado } from './lib/canais';
import { COR_PADRAO } from './lib/graficos';
import { TITULO_DO_SITE, enderecoDaTela, telaDoEndereco, tituloDaTela } from './lib/enderecos';
import type { GuardaDaSaida } from './components/Estudio';
import { focarNoConteudo } from './components/ui/PularParaOConteudo';
import {
  ErroAoSalvar,
  sairDaConta,
  subscribeAuth,
  subscribeWebinars,
  agendarWebinar,
  excluirWebinar,
  subscribeTransmissionSettings,
  salvarTransmissao,
  salvarCanais,
  type FalhaAoSalvar,
  type SituacaoDosWebinars,
} from './lib/dadosDaConta';

// O site público não leva o app: o estúdio, o PDF e as telas da conta vêm em
// pedaços à parte, baixados só por quem entrou (ou abriu a sala de convidado).
const Dashboard = lazy(() => import('./components/Dashboard').then((m) => ({ default: m.Dashboard })));
const WebinarsPagina = lazy(() => import('./components/WebinarsPagina').then((m) => ({ default: m.WebinarsPagina })));
const CriarWebinarModal = lazy(() => import('./components/CriarWebinarModal').then((m) => ({ default: m.CriarWebinarModal })));
const ConfiguracoesPagina = lazy(() => import('./components/ConfiguracoesPagina').then((m) => ({ default: m.ConfiguracoesPagina })));
const Estudio = lazy(() => import('./components/Estudio').then((m) => ({ default: m.Estudio })));
const SuperAdminPanel = lazy(() => import('./components/SuperAdminPanel').then((m) => ({ default: m.SuperAdminPanel })));
const PlansModal = lazy(() => import('./components/PlansModal').then((m) => ({ default: m.PlansModal })));
const PlanoPagina = lazy(() => import('./components/PlanoPagina').then((m) => ({ default: m.PlanoPagina })));
const CadastroPagina = lazy(() => import('./components/CadastroPagina').then((m) => ({ default: m.CadastroPagina })));
const AddChannelsModal = lazy(() => import('./components/AddChannelsModal').then((m) => ({ default: m.AddChannelsModal })));
const MidiaDoEstudioProvider = lazy(() => import('./context/MidiaDoEstudio').then((m) => ({ default: m.MidiaDoEstudioProvider })));
const SalaDoConvidado = lazy(() => import('./components/SalaDoConvidado').then((m) => ({ default: m.SalaDoConvidado })));
const CanaisPagina = lazy(() => import('./components/CanaisPagina').then((m) => ({ default: m.CanaisPagina })));

/** O que a tela diz quando um webinar não saiu do banco, com a saída. */
const FRASE_DA_EXCLUSAO: Record<FalhaAoSalvar, string> = {
  'sem-login': 'Sua sessão expirou. Entre de novo e exclua outra vez.',
  'sem-conexao': 'Sem conexão com a sua conta agora. Tente de novo em instantes.',
  'sem-confirmacao': 'Não deu para confirmar a exclusão. Confira a conexão e tente de novo.',
  'limite-da-conta': 'O banco recusou a exclusão. Tente de novo.',
  'grande-demais': 'O banco recusou a exclusão. Tente de novo.',
  recusado: 'O banco recusou a exclusão. Tente de novo.',
};

/** Na vez de ligar, o plano já não comporta mais um canal ligado: o canal fica como estava. */
class AlemDoLimite extends Error {}

export default function App() {
  // User state
  const [user, setUser] = useState<{
    uid?: string;
    email: string;
    name: string;
    plan: 'Standard' | 'Professional' | 'Business' | 'Free Trial';
    isExpired: boolean;
    trialDays: number;
    // `role` vem do perfil gravado no login e já era lido por SuperAdminPanel,
    // mas faltava neste tipo — então o campo existia em tempo de execução e
    // era invisível para quem lê o código.
    role?: 'super-admin' | 'client';
    subscriptionStatus?: 'trial' | 'active' | 'past_due' | 'canceled' | 'expired';
    trialEndsAt?: string;
  } | null>(null);

  // Com a conta aberta, os pedaços do app descem em segundo plano: trocar de
  // tela (o estúdio, sobretudo) não espera a rede nem pisca o carregamento
  const contaAberta = Boolean(user);
  useEffect(() => {
    if (!contaAberta) return;
    void import('./components/Estudio');
    void import('./context/MidiaDoEstudio');
    void import('./components/CanaisPagina');
    void import('./components/WebinarsPagina');
    void import('./components/ConfiguracoesPagina');
    void import('./components/PlanoPagina');
    void import('./components/CadastroPagina');
  }, [contaAberta]);

  const [isPlansModalOpen, setIsPlansModalOpen] = useState(false);
  const [isAddChannelsModalOpen, setIsAddChannelsModalOpen] = useState(false);
  // Plataforma em que o modal de canais abre direto (o "conserta num clique").
  const [plataformaDoModalDeCanais, setPlataformaDoModalDeCanais] = useState<string | undefined>(undefined);
  const [canalDoModalDeCanais, setCanalDoModalDeCanais] = useState<string | undefined>(undefined);
  const toast = useToast();
  const [plansModalReason, setPlansModalReason] = useState<'live' | 'record' | 'upgrade' | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'success' | 'cancelled' | null>(null);

  // A sessão vale, mas o perfil não veio: a tela diz isso, em vez de mostrar o site como se não houvesse conta
  const [perfilFalhou, setPerfilFalhou] = useState<{ tentarDeNovo: () => void; tentando: boolean; tentativas: number } | null>(null);

  // Quando a conta desta aba sai ou dá lugar a outra (sair da conta, a sessão
  // acabar, outra aba entrar com outra conta), a página recarrega: os canais
  // com as chaves, os webinars e o resto da conta moram na memória do app. Sem
  // recarregar, ficavam para quem entrasse depois nesta aba e, se essa pessoa
  // não tivesse canais salvos, eram gravados na conta dela.
  useEffect(() => {
    const unsubscribe = subscribeAuth(
      (userProfile) => {
        setUser(userProfile);
        setPerfilFalhou(null);
      },
      () => window.location.replace('/'),
      (tentarDeNovo) => setPerfilFalhou((antes) => ({ tentarDeNovo, tentando: false, tentativas: antes?.tentando ? antes.tentativas + 1 : antes?.tentativas ?? 0 })),
    );
    return () => unsubscribe();
  }, []);

  // Em desenvolvimento, contra o Supabase local, o app entra sozinho com uma
  // conta de teste: recarregar a página não custa um login. Em produção o Vite
  // apaga esta chamada. Quem sai de propósito não volta sozinho.
  useEffect(() => {
    void entrarSozinho();
  }, []);

  const handleLogout = async () => {
    // Antes de sair: senão a recarga logo abaixo entraria de novo sozinha, em
    // desenvolvimento, e não haveria como testar a saída
    desligarEntradaAutomatica();
    await sairDaConta();
    window.location.replace('/');
  };

  const handleRequirePlan = (feature: 'live' | 'record') => {
    setPlansModalReason(feature);
    setIsPlansModalOpen(true);
  };

  const isTrialExpired = Boolean(
    user && user.plan === 'Free Trial' && (user.isExpired || (user.trialDays !== undefined && user.trialDays <= 0))
  );

  const handleAuthSuccess = (newUser: { uid?: string; email: string; name: string; plan: 'Standard' | 'Professional' | 'Business' | 'Free Trial'; isExpired: boolean; trialDays: number; role?: 'super-admin' | 'client' }) => {
    setUser(newUser);
  };

  // Depois de o banco confirmar o nome (Dados de cadastro): o menu e o palco
  // passam a usar o nome novo sem esperar o próximo login.
  const atualizarNome = (nome: string) => {
    if (!user) return;
    setUser({ ...user, name: nome });
  };

  // Dados que o app guardava só neste navegador e que nada lê mais: a cópia do
  // perfil do login antigo (o perfil agora vem do servidor), os dados fiscais do
  // cadastro antigo (razão social, CPF/CNPJ, endereço; voltam com a cobrança),
  // as faturas e o consumo inventados da cobrança antiga e a configuração do
  // painel de qualidade de vídeo, que não chegava à live.
  useEffect(() => {
    try {
      [
        'pwstream_user', 'pwstream_billing_profile', 'pwstream_invoices', 'pwstream_member_minutes', 'pwstream_member_storage', 'pwstream_video_quality_config',
        // As abas e os recursos do estúdio que saíram na fase 2: a audiência de teste, os modelos de cena, o QR antigo,
        // o seletor de tela com PDF, as posições do logo e do banner de cada monitor e a trilha sonora
        'pwstream_audience_local', 'pwstream_scene_templates_v2', 'pw_qrcode_config', 'pwstreamer_selectedSharedSource',
        'pw_logo_pos', 'pw_logo_scale', 'pw_banner_pos', 'pw_banner_scale', 'pw_banner_width',
        // A página pública que saiu na fase 3 guardava as inscrições só neste navegador
        'webinar_registrations',
        // O painel técnico, que saiu, guardava os perfis de RTMP com as chaves em texto claro; a barra lateral, os presets
        'pw_rtmp_profiles', 'pwstream_custom_presets',
        // A mídia e o QR code do estúdio, guardados sem dono antes de ficarem por conta: a de uma pessoa
        // aparecia para quem entrasse depois no mesmo navegador. Saem, e quem usou envia de novo
        'pwstreamer_customLogos', 'pwstreamer_customWatermarks', 'pwstreamer_customOverlays', 'pwstreamer_customBackgrounds',
        'pwstreamer_customAudios', 'pwstreamer_videoClips', 'pwstreamer_activeVideoClip', 'pwstreamer_activeLogo',
        'pwstreamer_activeWatermark', 'pwstreamer_activeOverlay', 'pwstreamer_activeBackground', 'pw_hidden_templates',
        'pw_qr_do_estudio',
      ].forEach((chave) =>
        localStorage.removeItem(chave)
      );
      // A sessão do login antigo, do Firebase, que saiu na migração para o
      // Supabase. Sem isto, ela fica no navegador de quem já usou o app
      Object.keys(localStorage)
        .filter((chave) => chave.startsWith('firebase:'))
        .forEach((chave) => localStorage.removeItem(chave));
    } catch {
      /* armazenamento indisponível: não há o que limpar */
    }
    // Os bancos do Firebase: o primeiro guarda a sessão antiga
    if (typeof indexedDB !== 'undefined') {
      ['firebaseLocalStorageDb', 'firebase-heartbeat-database'].forEach((banco) => {
        try {
          indexedDB.deleteDatabase(banco);
        } catch {
          /* o navegador não deixou apagar: nada depende disso */
        }
      });
    }
  }, []);

  // Cada tela tem um endereço (lib/enderecos): recarregar fica nela, e Voltar anda entre elas
  const [telaInicial] = useState(() => telaDoEndereco(window.location.pathname));
  const [currentView, definirVista] = useState<VisaoDoApp>(telaInicial?.visao ?? 'dashboard');
  const [webinarNoEstudio, setWebinarNoEstudio] = useState<{ id: string; title: string } | undefined>(
    telaInicial?.webinarId ? { id: telaInicial.webinarId, title: '' } : undefined,
  );
  const irPara = (visao: VisaoDoApp, webinarId: string | null = null) => {
    const endereco = enderecoDaTela(visao, webinarId);
    if (window.location.pathname !== endereco) {
      window.history.pushState(null, '', endereco);
      window.scrollTo(0, 0);
    }
    definirVista(visao);
  };
  const setCurrentView = (visao: VisaoDoApp) => irPara(visao, visao === 'studio' ? webinarNoEstudio?.id : null);
  const guardaDaSaida = useRef<GuardaDaSaida | null>(null);
  // Para onde o botão Voltar ia, enquanto o estúdio pergunta se encerra a live
  const destinoDaSaida = useRef<VisaoDoApp | null>(null);
  // Ao sair do estúdio, o botão que o abriu já não existe e o foco caía no <body>:
  // ele vai para o título da tela de volta. Compara com a vista anterior de
  // verdade (não com uma flag de montagem, que o StrictMode dispara à toa).
  const vistaAnterior = useRef<VisaoDoApp>(currentView);
  useEffect(() => {
    const anterior = vistaAnterior.current;
    vistaAnterior.current = currentView;
    if (anterior !== 'studio' || currentView === 'studio') return;
    const id = window.requestAnimationFrame(() => {
      if (!document.activeElement || document.activeElement === document.body) focarNoConteudo();
    });
    return () => window.cancelAnimationFrame(id);
  }, [currentView]);

  // Handle direct URL route navigation for /admin or #admin
  useEffect(() => {
    const handleUrlRoute = () => {
      const pathname = window.location.pathname;
      const hash = window.location.hash;
      const search = window.location.search;

      // A rota /admin, #admin e ?mode=admin promoviam QUALQUER visitante à
      // visão de super-admin. Agora exigem o papel do perfil, que vem do
      // servidor.
      //
      // Isto é defesa em profundidade, NÃO autorização: qualquer verificação
      // no cliente é contornável. Quem autoriza é o servidor, a cada request
      // (SUPER_ADMIN_EMAILS, em src/middleware/auth.ts), e o banco, pela RLS
      // (app_private.is_super_admin(), com o papel que o servidor mantém igual
      // à mesma lista).
      const isSuperAdmin = user?.role === 'super-admin';
      // Sem conta ainda não há papel a conferir, e o endereço espera o login
      if (user && (pathname.endsWith('/admin') || hash === '#admin' || search.includes('mode=admin'))) {
        // Sem alarde: a rota simplesmente não existe para quem não é admin.
        const visao = isSuperAdmin ? 'super-admin' : 'dashboard';
        window.history.replaceState(null, '', enderecoDaTela(visao));
        definirVista(visao);
      }

      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('payment') === 'success') {
        setPaymentStatus('success');
        // Clear params without reloading
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (urlParams.get('payment') === 'cancelled') {
        setPaymentStatus('cancelled');
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };

    handleUrlRoute();
    window.addEventListener('hashchange', handleUrlRoute);
    return () => {
      window.removeEventListener('hashchange', handleUrlRoute);
    };
    // Depende do papel: com [] o handler fechava sobre o `user` do primeiro
    // render, e um admin que entrasse DEPOIS da montagem seria devolvido ao
    // dashboard ao usar a própria rota.
  }, [user?.role]);

  // Voltar e avançar do navegador. Do estúdio com uma live ou uma gravação em
  // curso, ele pergunta como o "Sair do estúdio": antes, Voltar deixava o app
  // e derrubava a live
  const aoVoltarRef = useRef<() => void>(() => {});
  aoVoltarRef.current = () => {
    const tela = telaDoEndereco(window.location.pathname);
    if (!tela) return;
    const guarda = guardaDaSaida.current;
    const oMesmoEstudio = tela.visao === 'studio' && tela.webinarId === (webinarNoEstudio?.id ?? null);
    if (currentView === 'studio' && !oMesmoEstudio && guarda?.precisa()) {
      window.history.pushState(null, '', enderecoDaTela('studio', webinarNoEstudio?.id));
      if (destinoDaSaida.current) return; // já está perguntando
      destinoDaSaida.current = tela.visao === 'studio' ? 'dashboard' : tela.visao;
      void guarda.sair().finally(() => {
        destinoDaSaida.current = null;
      });
      return;
    }
    // Um formulário aberto por cima era da tela que ficou para trás
    setIsCreateWebinarOpen(false);
    setIsAddChannelsModalOpen(false);
    setIsPlansModalOpen(false);
    if (tela.visao === 'super-admin' && user?.role !== 'super-admin') {
      window.history.replaceState(null, '', enderecoDaTela('dashboard'));
      definirVista('dashboard');
      return;
    }
    if (tela.visao === 'studio') setWebinarNoEstudio(tela.webinarId ? { id: tela.webinarId, title: '' } : undefined);
    definirVista(tela.visao);
  };
  useEffect(() => {
    const aoVoltar = () => aoVoltarRef.current();
    window.addEventListener('popstate', aoVoltar);
    return () => window.removeEventListener('popstate', aoVoltar);
  }, []);

  // Dynamic webinars list
  const [webinars, setWebinars] = useState<Array<{
    id: string; title: string;
    /** Só em webinars antigos: o campo saiu junto com a página pública. */
    desc?: string;
    time: string;
    channels: string[]; type: string; videoName: string;
    /** Horário em ISO 8601: dele vêm a ordem da lista e "Hoje/Amanhã". */
    startsAt?: string;
  // Começa vazio. Eram dois webinars inventados ("Como Alavancar suas
  // Vendas...", "Webinar de Boas-vindas...") que ficavam na tela sempre que
  // o Firestore não respondia — e o painel novo os anunciaria como "a
  // próxima live". A lista real chega pela assinatura abaixo.
  }>>([]);

  const handleDeleteWebinar = async (id: string) => {
    const excluido = webinars.find((w) => w.id === id);
    setWebinars(prev => prev.filter(w => w.id !== id));
    try {
      if (user) {
        await excluirWebinar(id);
      }
    } catch (erro) {
      // Não saiu do banco: volta à lista, e o aviso diz o motivo
      if (excluido) setWebinars((prev) => (prev.some((w) => w.id === id) ? prev : [...prev, excluido]));
      const motivo = erro instanceof ErroAoSalvar ? erro.motivo : 'recusado';
      toast.error('O webinar não foi excluído', FRASE_DA_EXCLUSAO[motivo]);
    }
  };

  // Agendar webinar (o rascunho mora no próprio modal)
  const [isCreateWebinarOpen, setIsCreateWebinarOpen] = useState(false);
  // Editar ou reagendar: o mesmo formulário, aberto com os dados do webinar e o foco no título ou na data
  const [webinarEmEdicao, setWebinarEmEdicao] = useState<{ id: string; foco: 'titulo' | 'data' } | null>(null);
  const editarWebinar = (webinar: { id: string }, foco: 'titulo' | 'data') => setWebinarEmEdicao({ id: webinar.id, foco });
  // Pelo id na lista atual: se outra aba excluir o webinar, o formulário fecha em vez de recriá-lo
  const emEdicao = webinarEmEdicao ? webinars.find((w) => w.id === webinarEmEdicao.id) : undefined;

  const [destinations, setDestinations] = useState<Destination[]>(INITIAL_DESTINATIONS);
  // O webinar pelo qual se entrou no estúdio: dá o nome da sessão e o roteiro dela

  // A cor dos gráficos da live (borda do card da câmera, banners, ticker, QR e
  // cronômetro) começa neutra. Era vermelha, e no estúdio o vermelho quer dizer
  // "no ar". Fica na conta, com as preferências de transmissão.
  const [streamColor, setStreamColor] = useState<string>(COR_PADRAO);
  /** O link da sala que a conta guarda; null enquanto ela não tem um, ou enquanto o banco não respondeu. */
  const [tokenDaSala, setTokenDaSala] = useState<string | null>(null);
  /** Grava o link da sala na conta e só então o usa: um link novo que não foi salvo não pode aposentar o antigo. */
  const salvarTokenDaSala = async (token: string) => {
    await salvarTransmissao({ salaToken: token });
    setTokenDaSala(token);
  };

  // O chat mora no app para sobreviver às idas e voltas do estúdio
  const [comments, setComments] = useState<Comment[]>(INITIAL_COMMENTS);

  // Limite de canais ligados ao mesmo tempo, do plano (plans.ts)
  const limiteDeLigados = limiteDeCanaisLigados(user?.plan);
  // Fora do estúdio, "Ver planos" leva à página de plano. No estúdio, o modal
  // por cima não tira ninguém do palco — a câmera e uma live em andamento.
  const abrirPlanos = () => {
    if (currentView === 'studio') {
      setPlansModalReason('upgrade');
      setIsPlansModalOpen(true);
    } else {
      setCurrentView('billing');
    }
  };

  // Legal Modal States
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy'>('terms');

  // De onde veio a lista de webinars e se a última busca falhou. Só a resposta
  // do banco (ou a cópia deste aparelho) tira a tela do "carregando".
  const [situacaoDosWebinars, setSituacaoDosWebinars] = useState<SituacaoDosWebinars>({ fonte: 'nenhuma', falhou: false });
  const [tentativaDosWebinars, setTentativaDosWebinars] = useState(0);
  // O banco já respondeu às configurações de transmissão desta conta (com ou
  // sem o documento). Só então o salvamento automático pode gravar.
  const [configuracoesDoBanco, setConfiguracoesDoBanco] = useState(false);

  // Destinations toggler
  // Ligar além do plano não liga: o canal fica como estava e o aviso diz por
  // quê e o que fazer. Antes o interruptor de Canais e a lista do estúdio
  // ligavam qualquer quantidade.
  const avisarLimiteDeCanais = (nome: string) =>
    toast.info(
      `${nome} continua desligado`,
      `Seu plano transmite para ${limiteDeLigados} canais ao mesmo tempo. Desligue outro antes de ligar este.`,
      { label: 'Ver planos', onClick: abrirPlanos },
    );

  // Os canais só mudam depois de o banco responder. Antes disso a lista na
  // memória é a vazia do começo (ou a cópia deste navegador), e cada mudança
  // grava a lista inteira: salvar por cima dela apagava os canais da conta.
  const canaisProntos = configuracoesDoBanco;
  const avisarCanaisCarregando = () =>
    toast.info('Seus canais ainda estão carregando', 'Espere um instante e tente de novo. Se não carregar, confira sua conexão.');

  // Os canais que o banco confirmou por último, e a fila das mudanças. Cada
  // mudança grava a lista inteira e parte da lista que a anterior deixou, na
  // sua vez: duas gravações ao mesmo tempo, cada uma com a sua lista, apagariam
  // uma a outra. A tela só muda depois da confirmação (Regra do Salvo de
  // Verdade); antes mudava na hora, e a falha chegava depois, num aviso.
  const canaisDaConta = useRef<Destination[]>(INITIAL_DESTINATIONS);
  const filaDosCanais = useRef<Promise<unknown>>(Promise.resolve());
  /** Resolve depois de o banco confirmar. Falha com `ErroAoSalvar`, ou com o que `mudar` lançar. */
  const mudarCanais = (mudar: (canais: Destination[]) => Destination[]): Promise<void> => {
    const vez = filaDosCanais.current.then(async () => {
      const novos = mudar(canaisDaConta.current);
      await salvarCanais(novos);
      canaisDaConta.current = novos;
      setDestinations(novos);
    });
    filaDosCanais.current = vez.catch(() => undefined);
    return vez;
  };

  // Ligar, desligar e remover, na página Canais, esperam o banco como o modal:
  // a linha diz "Salvando…" ou "Removendo…" e só muda depois da confirmação.
  // Na falha nada muda, e a linha diz o motivo e a saída. A situação mora aqui,
  // e não na página, para a falha continuar à vista depois de ir a outra tela.
  const [situacaoDosCanais, setSituacaoDosCanais] = useState<Record<string, SituacaoDoCanal>>({});
  const mudarNoCanal = async (canal: Destination, mudanca: MudancaNoCanal, mudar: (canais: Destination[]) => Destination[]) => {
    // Só a mudança mais recente do canal fala na linha: uma resposta atrasada não a desfaz
    const minha: SituacaoDoCanal = { tipo: 'salvando', mudanca };
    const terminar = (falha?: SituacaoDoCanal) =>
      setSituacaoDosCanais((atual) => {
        if (atual[canal.id] !== minha) return atual;
        const { [canal.id]: _terminada, ...resto } = atual;
        return falha ? { ...resto, [canal.id]: falha } : resto;
      });
    setSituacaoDosCanais((atual) => ({ ...atual, [canal.id]: minha }));
    try {
      await mudarCanais(mudar);
      terminar();
    } catch (erro) {
      if (erro instanceof AlemDoLimite) {
        terminar();
        avisarLimiteDeCanais(canal.name);
        return;
      }
      terminar({ tipo: 'falhou', mudanca, motivo: erro instanceof ErroAoSalvar ? erro.motivo : 'recusado' });
    }
  };

  const handleToggleDestination = (id: string, ligar: boolean) => {
    if (!canaisProntos) {
      avisarCanaisCarregando();
      return;
    }
    const canal = destinations.find(d => d.id === id);
    if (!canal) return;
    if (ligar && !cabeLigado(destinations, id, limiteDeLigados)) {
      avisarLimiteDeCanais(canal.name);
      return;
    }
    void mudarNoCanal(canal, ligar ? 'ligar' : 'desligar', (canais) => {
      // Na vez desta mudança, outra da fila pode ter ligado um canal antes
      if (ligar && !cabeLigado(canais, id, limiteDeLigados)) throw new AlemDoLimite();
      return canais.map(d => d.id === id ? { ...d, selected: ligar } : d);
    });
  };

  // Conectar ou editar (modal de canais). Resolve só depois de o banco
  // confirmar, e só então o canal muda na tela; a falha rejeita com
  // `ErroAoSalvar`, e o modal fica aberto com o que foi digitado. Sem os canais
  // carregados, não grava e devolve false.
  const handleAddOrUpdateDestination = async (newDest: Destination): Promise<boolean> => {
    if (!canaisProntos) {
      avisarCanaisCarregando();
      return false;
    }
    // Pelo id, só. Casar também pela plataforma sobrescrevia o primeiro canal
    // dela — com dois servidores RTMP, editar o segundo apagava o primeiro.
    // Quem decide ligar é o modal: editar não liga um canal desligado, e um
    // canal novo além do limite do plano entra desligado.
    await mudarCanais((canais) =>
      canais.some(d => d.id === newDest.id)
        ? canais.map(d => d.id === newDest.id ? { ...d, ...newDest } : d)
        : [newDest, ...canais],
    );
    return true;
  };

  // Remover canal: não existia — um canal conectado ficava para sempre.
  const handleRemoveDestination = (id: string) => {
    if (!canaisProntos) {
      avisarCanaisCarregando();
      return;
    }
    const canal = destinations.find(d => d.id === id);
    if (!canal) return;
    void mudarNoCanal(canal, 'remover', (canais) => canais.filter(d => d.id !== id));
  };

  // "Tentar de novo" na linha da falha: a mesma mudança, sem perguntar de novo
  const tentarDeNovoNoCanal = (id: string) => {
    const situacao = situacaoDosCanais[id];
    if (situacao?.tipo !== 'falhou') return;
    if (situacao.mudanca === 'remover') handleRemoveDestination(id);
    else handleToggleDestination(id, situacao.mudanca === 'ligar');
  };

  // Ações das telas da casca (painel, canais, webinars)
  const conectarCanal = (plataforma?: string) => {
    setCanalDoModalDeCanais(undefined);
    setPlataformaDoModalDeCanais(plataforma);
    setIsAddChannelsModalOpen(true);
  };
  // Editar ESTE canal: pelo id, e não pela plataforma — um servidor RTMP
  // criado no estúdio (NGINX, SRS…) não tem linha própria no modal.
  const editarCanal = (id: string) => {
    setPlataformaDoModalDeCanais(undefined);
    setCanalDoModalDeCanais(id);
    setIsAddChannelsModalOpen(true);
  };
  // O webinar do estúdio é lido da lista assinada pelo id: um título editado
  // noutra aba chega, e um webinar excluído com o estúdio aberto não é
  // trocado por outro em silêncio (fica o título, sem canais planejados)
  const webinarAtual = webinarNoEstudio ? webinars.find((w) => w.id === webinarNoEstudio.id) : undefined;
  const webinarDoEstudio = webinarNoEstudio
    ? {
        id: webinarNoEstudio.id,
        title: webinarAtual?.title ?? webinarNoEstudio.title,
        channels: webinarAtual?.channels,
        removido: situacaoDosWebinars.fonte === 'banco' && !webinarAtual,
      }
    : undefined;

  const entrarNoEstudio = (webinar?: { id: string; title: string }) => {
    setWebinarNoEstudio(webinar ? { id: webinar.id, title: webinar.title } : undefined);
    irPara('studio', webinar?.id);
  };

  const tituloDoEstudio = webinarDoEstudio?.title;
  useEffect(() => {
    const caminho = window.location.pathname;
    document.title = /^\/sala\//.test(caminho)
      ? 'Sala do convidado · PwStreamer'
      : !enderecoConhecido(caminho)
        ? 'Página não encontrada · PwStreamer'
        : user
          ? tituloDaTela(currentView, tituloDoEstudio)
          : TITULO_DO_SITE;
  }, [user, currentView, tituloDoEstudio]);

  // -------------------------------------------------------------
  // OS DADOS DA CONTA (Supabase)
  // -------------------------------------------------------------
  useEffect(() => {
    if (!user?.uid) return;

    setConfiguracoesDoBanco(false);
    setTokenDaSala(null);

    // Banners, tickers e roteiros são do estúdio, que os assina quando abre
    const unsubSettings = subscribeTransmissionSettings(
      user.uid,
      (settings) => {
        if (settings.destinations) {
          // O que a conta tem agora: a próxima mudança nos canais parte daqui
          canaisDaConta.current = settings.destinations;
          setDestinations(prev => JSON.stringify(prev) === JSON.stringify(settings.destinations) ? prev : settings.destinations);
        }
        if (settings.streamColor) setStreamColor(settings.streamColor);
        if (settings.salaToken) setTokenDaSala(settings.salaToken);
      },
      () => setConfiguracoesDoBanco(true),
    );

    return () => {
      unsubSettings();
    };
  }, [user?.uid]);

  // Os webinars, à parte: "Tentar de novo" assina outra vez sem mexer nos canais
  useEffect(() => {
    if (!user?.uid) return;
    setSituacaoDosWebinars((s) => ({ ...s, falhou: false }));
    return subscribeWebinars(
      user.uid,
      (webinarsDaConta, fonte) => {
        setWebinars(webinarsDaConta);
        // A cópia do aparelho não apaga a resposta do banco que já chegou
        setSituacaoDosWebinars((s) => ({ fonte: fonte === 'aparelho' && s.fonte === 'banco' ? 'banco' : fonte, falhou: false }));
      },
      () => setSituacaoDosWebinars((s) => ({ ...s, falhou: true })),
    );
  }, [user?.uid, tentativaDosWebinars]);
  const tentarDeNovoOsWebinars = () => setTentativaDosWebinars((n) => n + 1);

  // Salva a cor dos gráficos pouco depois de mudar, e só depois de o banco
  // responder às configurações. Os canais saíram daqui: cada mudança neles
  // grava na hora e espera a confirmação (mudarCanais), e este salvamento, sem
  // esperar e calado na falha, gravava a lista de novo por trás, até por cima da
  // mudança de outra aba. Saíram antes o servidor e a chave de exemplo (gravados
  // em toda conta), o formato e a qualidade de uma gravação que não existe, as
  // animações antigas do logo e do banner e o estilo de texto, que o palco não
  // lia.
  useEffect(() => {
    if (!user?.uid || !configuracoesDoBanco) return;
    const timeout = setTimeout(() => {
      void salvarTransmissao({ streamColor }).catch((erro) =>
        console.warn('Cor dos gráficos não salva:', erro),
      );
    }, 1500);
    return () => clearTimeout(timeout);
  }, [user?.uid, streamColor, configuracoesDoBanco]);

  // Post chat comments manually
  const handlePostComment = (text: string) => {
    const now = new Date();
    const timestamp = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const newComment: Comment = {
      id: `user-comm-${Date.now()}`,
      authorName: user?.name ? `${user.name.split(' ')[0]} (Você)` : 'Você',
      authorAvatar: '',
      text,
      platform: 'studio',
      timestamp
    };
    // Sem moderação: só quem opera escreve aqui, e a lista de palavras escondia
    // de quem escreveu a própria mensagem ("grátis", um link)
    setComments((prev) => [...prev, newComment]);
  };

  const handleClearComments = () => {
    setComments([]);
  };

  // A página do convidado é pública: quem recebe o link entra sem conta,
  // como numa chamada do Meet. Fica antes do portão de login de propósito.
  // O link pode levar a assinatura do servidor (/sala/<token>/<assinatura>), que dá o TURN
  const sala = window.location.pathname.match(/^\/sala\/([^/]+)(?:\/([^/]+))?\/?$/);
  if (sala) {
    return (
      <Suspense fallback={null}>
        <SalaDoConvidado token={sala[1]} assinatura={sala[2]} />
      </Suspense>
    );
  }

  // Um endereço que o app não conhece diz isso, com ou sem conta, em vez de abrir o início calado
  if (!enderecoConhecido(window.location.pathname)) return <PaginaNaoEncontrada />;

  if (!user && perfilFalhou) {
    return (
      <ContaIndisponivel
        tentando={perfilFalhou.tentando}
        tentativas={perfilFalhou.tentativas}
        onTentarDeNovo={() => {
          setPerfilFalhou({ ...perfilFalhou, tentando: true });
          perfilFalhou.tentarDeNovo();
        }}
        onSair={handleLogout}
      />
    );
  }

  if (!user) {
    return (
      <AuthAndPricing 
        onAuthSuccess={handleAuthSuccess} 
        // Quem abriu o endereço de uma tela da conta quer entrar, não conhecer o site
        initialView={telaInicial && telaInicial.visao !== 'dashboard' ? 'login' : 'landing'}
      />
    );
  }

  return (
    <div
      /* No estúdio a tela INTEIRA é o console — cabeçalho incluído. Os chips
         escuros do cabeçalho (LIVE STREAM, 1080p, alternador de tema) ficavam
         fora do escopo e recebiam os tokens de texto do tema claro sobre
         fundo escuro: 2,24–3,55:1. */
      data-surface={currentView === 'studio' ? 'console' : undefined}
      className={`bg-[var(--bg)] font-sans text-[var(--ink-hi)] flex flex-col ${currentView === 'studio' ? 'h-[100dvh] max-h-[100dvh] overflow-hidden' : 'fundo-pontos relative min-h-[100dvh] pb-[var(--barra-de-baixo)] md:pl-19'}`}>
      
      <Suspense fallback={<div className="flex-1" />}>
      {/* O estúdio tem a própria barra, dentro dele. As outras telas, a casca do app. */}
      {currentView !== 'studio' && (
        <AppHeader user={user} currentView={currentView} onNavigate={setCurrentView} onLogout={handleLogout} />
      )}

      {currentView === 'studio' ? (
        <MidiaDoEstudioProvider key={user.uid} conta={user.uid}>
          <Estudio
            // Voltar de um webinar para outro troca de estúdio: o roteiro e o que estava no programa são de cada um
            key={webinarNoEstudio?.id ?? 'sem-agenda'}
            usuario={{ uid: user.uid, name: user.name }}
            limiteDePessoas={getPlan(user.plan)?.participantes ?? 3}
            contaSemPlano={Boolean(user.isExpired)}
            onVerPlanos={() => handleRequirePlan('live')}
            webinar={webinarDoEstudio}
            canais={destinations}
            onCanais={() => setIsAddChannelsModalOpen(true)}
            onSair={() => setCurrentView(destinoDaSaida.current ?? 'dashboard')}
            guardaDaSaida={guardaDaSaida}
            comentarios={comments}
            onComentar={handlePostComment}
            onLimparChat={handleClearComments}
            cor={streamColor}
            onCor={setStreamColor}
            tokenDaConta={tokenDaSala}
            contaRespondeu={configuracoesDoBanco}
            onTokenDaSala={salvarTokenDaSala}
          />
        </MidiaDoEstudioProvider>
      ) : currentView === 'super-admin' && user.role === 'super-admin' ? (
        <SuperAdminPanel onBack={() => setCurrentView('dashboard')} onSair={handleLogout} user={user} />
      ) : currentView === 'billing' ? (
        <PlanoPagina user={user} />
      ) : currentView === 'profile' ? (
        <CadastroPagina user={user} onNomeSalvo={atualizarNome} onSair={handleLogout} />
      ) : currentView === 'channels' ? (
        <CanaisPagina
          canais={destinations}
          situacaoDosCanais={situacaoDosCanais}
          onConectarCanal={conectarCanal}
          onEditarCanal={editarCanal}
          onAlternarCanal={handleToggleDestination}
          onRemoverCanal={handleRemoveDestination}
          onTentarDeNovo={tentarDeNovoNoCanal}
          onSair={handleLogout}
          limiteDeLigados={limiteDeLigados}
        />
      ) : currentView === 'webinars' ? (
        <WebinarsPagina
          webinars={webinars}
          situacao={situacaoDosWebinars}
          onTentarDeNovo={tentarDeNovoOsWebinars}
          onAgendar={() => setIsCreateWebinarOpen(true)}
          onEntrar={entrarNoEstudio}
          onExcluir={(webinar) => handleDeleteWebinar(webinar.id)}
          onEditar={editarWebinar}
        />
      ) : currentView === 'settings' ? (
        <ConfiguracoesPagina
          ehSuperAdmin={user?.role === 'super-admin'}
          onIrPara={setCurrentView}
          plano={user ? situacaoDoPlano(user) : undefined}
        />
      ) : (
        <Dashboard
          webinars={webinars}
          situacao={situacaoDosWebinars}
          onTentarDeNovo={tentarDeNovoOsWebinars}
          contaSemPlano={Boolean(user?.isExpired)}
          fimDoTeste={user?.plan === 'Free Trial' ? user.trialEndsAt : undefined}
          onVerPlanos={() => setCurrentView('billing')}
          canais={destinations}
          onEntrarNoEstudio={entrarNoEstudio}
          onAgendar={() => setIsCreateWebinarOpen(true)}
          onEditarWebinar={editarWebinar}
          onConectarCanal={conectarCanal}
          onEditarCanal={editarCanal}
          onVerCanais={() => setCurrentView('channels')}
          onVerWebinars={() => setCurrentView('webinars')}
        />
      )}

      {/* Rodapé da casca. Era em inglês ("All Rights Reserved... Developed and
          Maintained by"), com links em caixa alta, um segundo logo e um link
          de suporte para uma página que não existe. */}
      {currentView !== 'studio' && (
        <footer className="border-t border-[var(--line)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-xs text-[var(--ink-lo)] sm:px-6">
            <p>© {new Date().getFullYear()} PW Stream Online</p>
            <div className="flex gap-5">
              <AcaoDeTexto tamanho="xs" onClick={() => { setLegalModalType('terms'); setLegalModalOpen(true); }}>
                Termos de uso
              </AcaoDeTexto>
              <AcaoDeTexto tamanho="xs" onClick={() => { setLegalModalType('privacy'); setLegalModalOpen(true); }}>
                Privacidade
              </AcaoDeTexto>
            </div>
          </div>
        </footer>
      )}

      {/* 4. Agendar webinar */}
      <CriarWebinarModal
        isOpen={isCreateWebinarOpen}
        onClose={() => setIsCreateWebinarOpen(false)}
        canais={destinations}
        onAgendar={async (webinar) => {
          // Só depois de o banco confirmar: se falhar, o modal fica aberto
          // com o rascunho e diz a saída.
          await agendarWebinar(webinar);
          setWebinars((prev) => [webinar, ...prev.filter((w) => w.id !== webinar.id)]);
          setIsCreateWebinarOpen(false);
          toast.success('Webinar agendado', rotuloDoHorario(webinar));
        }}
        onSair={handleLogout}
      />

      {/* 4b. Editar ou reagendar: montado por edição (key no id), para começar dos dados do webinar */}
      {emEdicao && webinarEmEdicao && (
        <CriarWebinarModal
          key={emEdicao.id}
          isOpen
          editando={emEdicao}
          focoInicial={webinarEmEdicao.foco}
          onClose={() => setWebinarEmEdicao(null)}
          canais={destinations}
          onAgendar={async (webinar) => {
            await agendarWebinar(webinar);
            setWebinars((prev) => prev.map((w) => (w.id === webinar.id ? webinar : w)));
            setWebinarEmEdicao(null);
            toast.success('Webinar atualizado', rotuloDoHorario(webinar));
          }}
          onSair={handleLogout}
        />
      )}

      {/* Interactive Legal Document Modals */}
      <LegalModal 
        isOpen={legalModalOpen}
        type={legalModalType}
        onClose={() => setLegalModalOpen(false)}
      />

      {/* Add Channels / Multi-Platform Transmission Modal */}
      <AddChannelsModal
        isOpen={isAddChannelsModalOpen}
        onClose={() => { setIsAddChannelsModalOpen(false); setPlataformaDoModalDeCanais(undefined); setCanalDoModalDeCanais(undefined); }}
        plataformaInicial={plataformaDoModalDeCanais}
        canalInicialId={canalDoModalDeCanais}
        destinations={destinations}
        onAddOrUpdateDestination={handleAddOrUpdateDestination}
        onSair={handleLogout}
        currentPlan={user?.plan || 'Free Trial'}
        onOpenUpgrade={() => {
          setIsAddChannelsModalOpen(false);
          abrirPlanos();
        }}
      />

      {/* Plans Modal */}
      {(isPlansModalOpen || paymentStatus === 'success') && user && (
        <PlansModal
          onClose={() => {
            setIsPlansModalOpen(false);
            setPlansModalReason(null);
            setPaymentStatus(null);
          }}
          currentPlan={user.plan}
          reason={plansModalReason}
        />
      )}
      </Suspense>
    </div>
  );
}
