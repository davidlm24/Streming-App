import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Plus, Radio } from 'lucide-react';
import type { ApresentacaoNoPalco, ClipeNoPalco, Comment, Destination, GeometriaDoCard, GraficosDoPalco, Participant, StudioSceneState } from '../types';
import { CENAS, CENA_INICIAL, FONTE_CAMERA, FONTE_TELA, cenaPeloId, convidadosDoEstado, mostraPessoas, layoutUsaCard, lerCardSalvo, precisaDaTela, salvarCard, type Cena } from '../lib/cenas';
import { LOGO_PADRAO, QR_PADRAO, graficosVazios, mudancasNoCorte, normalizarLink, relogioParado, type RelogioDoCronometro } from '../lib/graficos';
import { AJUSTES_PADRAO, dentroDoQuadro, type AjustesDaCamera } from '../lib/camera';
import { useRoteiro } from '../lib/useRoteiro';
import { useListaDaConta } from '../lib/useListaDaConta';
import { EVENTOS_DO_PLAYER, ajustarPlayer, criarPlayer, desenhaATela, situacaoDoClipe, soltarPlayer, tocar, type PlayerDoClipe } from '../lib/playerDoClipe';
import { estadoDoCanal, nomeDaPlataforma } from '../lib/canais';
import { desistirDaTransmissao, pedirTransmissao } from '../lib/transmissao';
import { useTransmissaoDisponivel } from '../lib/useTransmissaoDisponivel';
import { impedimentoDoAr } from '../lib/prontidao';
import { comecarTransmissao, type TransmissaoEmCurso } from '../lib/palco/transmissor';
import type { SituacaoDaSubida } from '../lib/palco/filaDaSubida';
import { fraseDaQueda, tituloDaQueda, type QuedaDaLive } from '../lib/quedaDaLive';
import { leituraDoCanal, mudarCanal, resumoDosCanais, type CanalDaLive } from '../lib/canaisDaLive';
import { formatarTempo, juntar } from '../lib/graficos';
import { salvarBanners, salvarTickers, subscribeBanners, subscribeTickers } from '../lib/dadosDaConta';
import { useMidiaDoEstudio } from '../context/MidiaDoEstudio';
import { ModoDireto } from '../context/ModoDaMesa';
import { getSupabaseBrowserClient } from '../lib/supabase';
import { MalhaDaSala, type PessoaDaSala } from '../lib/sala/malha';
import { avisoDeSaida, presencasDoPrograma, type PalcoDosConvidados } from '../lib/sala/palco';
import { acertoDoToken, guardarTokenDaSala, lerOuCriarTokenDaSala, novoTokenDeSala } from '../lib/sala/token';
import { assinarSala, obterIceDaSala } from '../lib/sala/ice';
import { SomDe } from './SalaDoConvidado';
import { BarraDoEstudio, type ProximoPasso, type ResolucaoDoPrograma } from './BarraDoEstudio';
import { CanaisDaLive } from './CanaisDaLive';
import { PalcoDoPrograma } from './PalcoDoPrograma';
import { CompositorDoPrograma, type SaidaDaFusao } from '../lib/palco/compositor';
import { baixarGravacao, comecarGravacao, type GravacaoEmCurso } from '../lib/palco/gravador';
import { PainelAudio } from './PainelAudio';
import { SecaoDaApresentacao } from './SecaoDaApresentacao';
import { useApresentacao } from '../lib/useApresentacao';
import { CAPTURA_PADRAO, capturaValida, lerCaptura, pedirCaptura, restricoesDeAudio, restricoesDeVideo, type AjustesDaCaptura, type FalhaDoAparelho } from '../lib/captura';
import { DivisorDeColuna } from './DivisorDeColuna';
import { BarraDoPalco, BotoesDeTransicao, CenasDoPalco, DURACAO_DA_FUSAO, type BloqueioDoCorte, type Transicao } from './CenasETransicao';
import { BotaoDasGuias, MesaDeMonitores, ProximoCorte, RecadoNaFaixa, type Recado } from './MonitoresDoEstudio';
import { ColunaDePessoas, PainelDePessoas, type PessoasProps } from './PessoasNaChamada';
import { FERRAMENTA_INICIAL, PainelDoEstudio, type Ferramenta } from './PainelDoEstudio';
import { AparelhosDoEstudio } from './AparelhosDoEstudio';
import { StudioPreview } from './StudioPreview';
import { VirtualizedChat } from './VirtualizedChat';
import { PainelDaMarca, PainelGraficos, type EscolhaDosGraficos } from './PainelGraficos';
import { PainelRoteiro } from './PainelRoteiro';
import { PainelQrCode, type QrDoEstudio } from './PainelQrCode';
import { PainelMidia } from './PainelMidia';
import { PainelCamera, PainelDoQuadro } from './PainelCamera';
import { PainelDeAjuda, PainelPreparo, pendenciasDoEstudio, type SituacaoDoEstudio } from './PainelPreparo';
import {
  ControlesDaJanela,
  JanelaDoTeleprompter,
  LeitorDoRoteiro,
  TAMANHO_NA_JANELA,
  TELEPROMPTER_INICIAL,
  abrirJanelaDoTeleprompter,
  type EstadoDoTeleprompter,
  type JanelaAberta,
} from './Teleprompter';
import { useToast } from './ui/Toast';
import { useFocoSeguro } from '../lib/useFocoSeguro';
import { useMaterialDoEstudio } from '../lib/useMaterialDoEstudio';
import { COMPACTO, FORA_DO_CELULAR, MONITOR_GRANDE, TELA_LARGA, useConsulta } from '../lib/useConsulta';
import { acaoDaTecla, tecladoOcupado } from '../lib/atalhosDoEstudio';
import { fraseDoUltimo, guardarUltimo, lerUltimo, retratoDoPrograma, type UltimoEstudio } from '../lib/ultimoEstudio';
import { useConfirm } from './ui/ConfirmDialog';
import { ConfirmarAoVivo } from './ConfirmarAoVivo';

/** Uma preferência do estúdio guardada neste navegador (posições, velocidades, ajustes da câmera). */
function usePreferencia<T>(chave: string, inicial: T, aoLer: (salvo: T) => T = (v) => v) {
  const [valor, setValor] = useState<T>(() => {
    try {
      const salvo = localStorage.getItem(chave);
      return salvo ? aoLer({ ...inicial, ...JSON.parse(salvo) }) : inicial;
    } catch {
      return inicial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      // Sem armazenamento, a preferência volta ao padrão na próxima visita
    }
  }, [chave, valor]);
  return [valor, setValor] as const;
}

const ESCOLHA_INICIAL: EscolhaDosGraficos = {
  bannerId: null,
  bannerPosicao: 'embaixo',
  tickerId: null,
  tickerVelocidade: 'normal',
  tickerDirecao: 'esquerda',
  logo: { ...LOGO_PADRAO },
  cronometro: { noPreview: false, titulo: '' },
};

// A coluna da ferramenta no computador, em px. O máximo também é limitado pela
// janela (tetoNaJanela), para a imagem nunca ficar sem espaço. `padrao` não é
// uma largura: guardado, quer dizer "a automática" (LARGURA_AUTOMATICA).
const COLUNAS = {
  painel: { minimo: 312, maximo: 528, padrao: 376, tetoNaJanela: 0.36 },
} as const;
/** O trilho mais a ferramenta: justa no notebook, folgada no monitor grande. */
const LARGURA_AUTOMATICA = { notebook: 368, monitor: 464 };

interface Colunas {
  painel: number;
  painelRecolhido: boolean;
  /** A coluna Pessoas aberta, nos monitores grandes. No notebook ela começa fechada a cada visita. */
  pessoas: boolean;
}
const COLUNAS_INICIAIS: Colunas = { painel: COLUNAS.painel.padrao, painelRecolhido: false, pessoas: true };
const entre = (valor: unknown, { minimo, maximo, padrao }: { minimo: number; maximo: number; padrao: number; tetoNaJanela: number }) =>
  typeof valor === 'number' && Number.isFinite(valor) ? Math.min(maximo, Math.max(minimo, Math.round(valor))) : padrao;

interface LiveEmCurso {
  id: string;
  curso: TransmissaoEmCurso;
  canais: CanalDaLive[];
  /** Algum canal já recebeu a live: encerrar passa a perguntar, mesmo com ele religando agora. */
  jaNoAr: boolean;
}

const QR_INICIAL: QrDoEstudio = { link: '', titulo: '', preco: '', ...QR_PADRAO, noPreview: false };

/**
 * O que o app consulta quando o botão Voltar do navegador quer sair do
 * estúdio: com uma live ou uma gravação em curso, a saída pergunta antes.
 */
export interface GuardaDaSaida {
  precisa: () => boolean;
  sair: () => Promise<void>;
}

interface EstudioProps {
  /** A conta: a mídia, o QR code, os banners e os tickers do estúdio são dela. */
  usuario: { uid: string; name?: string };
  /** Pessoas na tela no máximo, contando quem opera (plans.participantes). */
  limiteDePessoas: number;
  /** A conta está sem plano ativo: o servidor recusa a live, e o estúdio diz isso antes de confirmar. */
  contaSemPlano: boolean;
  /** Abre os planos por cima do palco, quando é a falta de um que impede a live. */
  onVerPlanos: () => void;
  /**
   * O webinar pelo qual se entrou no estúdio, quando houver. O roteiro é dele,
   * e `channels` (os nomes das plataformas planejadas) é o que a confirmação de
   * "Entrar ao vivo" compara com quem de fato recebe. `removido`: foi excluído
   * com o estúdio aberto.
   */
  webinar?: { id: string; title: string; channels?: string[]; removido?: boolean };
  canais: Destination[];
  onCanais: () => void;
  onSair: () => void;
  /** Preenchida enquanto o estúdio está aberto. */
  guardaDaSaida: { current: GuardaDaSaida | null };
  /** O chat mora no app: sobrevive às idas e voltas do estúdio. */
  comentarios: Comment[];
  onComentar: (texto: string) => void;
  onLimparChat: () => void;
  /** A cor dos gráficos, guardada na conta com as outras preferências de transmissão. */
  cor: string;
  onCor: (cor: string) => void;
  /** O link da sala que a conta guarda, o mesmo em todo computador; null enquanto ela não tem um. */
  tokenDaConta: string | null;
  /** O banco já respondeu: antes disso, "sem link na conta" ainda não é uma resposta. */
  contaRespondeu: boolean;
  /** Grava o link na conta; rejeita quando o banco não confirma. */
  onTokenDaSala: (token: string) => Promise<void>;
}

/**
 * O estúdio: as pessoas à esquerda, a imagem com a barra dela no meio e as
 * ferramentas à direita. Ele é dono do que o console monta. O preview é o estado em
 * edição; o programa, o do último corte. O preview é desenhado em HTML pelo
 * StudioPreview; o programa, no canvas do compositor (lib/palco), que é o
 * vídeo gravado. Os dois partem de um StudioSceneState, com as mesmas medidas.
 *
 * Morava no App, com cerca de setenta estados, e o LeftSidebar recebia 160
 * props, parte delas de abas que nenhum caminho abria mais.
 */
export function Estudio({
  usuario,
  limiteDePessoas,
  contaSemPlano,
  onVerPlanos,
  webinar,
  canais,
  onCanais,
  onSair,
  guardaDaSaida,
  comentarios,
  onComentar,
  onLimparChat,
  cor,
  onCor,
  tokenDaConta,
  contaRespondeu,
  onTokenDaSala,
}: EstudioProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const midia = useMidiaDoEstudio();

  // ── Fontes: a câmera de quem opera e a tela compartilhada ─────────────────
  const nome = usuario.name?.trim().split(/\s+/)[0] || 'Apresentador';
// ── A sala de convidados: a chamada em volta do programa ─────────────────
  // O link é o segredo, como no Meet; a malha (lib/sala) conecta navegador a
  // navegador, e quem está na sala mora neste estado, para o painel, as cenas
  // e o compositor. Os efeitos que ligam a câmera e a tela à malha ficam mais
  // abaixo, depois de a captura existir.
  const [tokenDaSala, setTokenDaSala] = useState(() => tokenDaConta ?? lerOuCriarTokenDaSala(usuario.uid));
  const [pessoasDaSala, setPessoasDaSala] = useState<PessoaDaSala[]>([]);
  const [salaConectada, setSalaConectada] = useState(false);
  const trocandoOLinkRef = useRef(false);
  const criarMalha = (token: string) =>
    new MalhaDaSala(getSupabaseBrowserClient(), token, crypto.randomUUID(), {
      nome,
      anfitriao: true,
      aoMudar: (estado) => {
        // Outro anfitrião (uma segunda aba desta conta) não é convidado
        setPessoasDaSala(estado.pessoas.filter((p) => !p.anfitriao));
        setSalaConectada(estado.conectada);
      },
    });
  const [malha, setMalha] = useState(() => criarMalha(tokenDaSala));
  const trocarDeSala = (token: string) => {
    guardarTokenDaSala(usuario.uid, token);
    setTokenDaSala(token);
    // O aviso da troca é outro; ninguém "saiu da sala" um por um
    trocandoOLinkRef.current = true;
    setPessoasDaSala([]);
    setMalha(criarMalha(token)); // o efeito sai da malha antiga e entra na nova
  };
  // O link é da conta (lib/sala/token). Trocado em outro computador, este segue
  // o novo: ficar no antigo deixaria este estúdio numa sala que ninguém abre.
  const tokenPedidoAquiRef = useRef<string | null>(null);
  const gravandoOTokenRef = useRef(false);
  useEffect(() => {
    const acerto = acertoDoToken(tokenDaConta, tokenDaSala, contaRespondeu);
    if (acerto === 'seguir-a-conta' && tokenDaConta) {
      if (tokenPedidoAquiRef.current !== tokenDaConta && pessoasDaSala.length > 0) {
        toast.info('O link da sala mudou', 'Ele foi trocado em outra aba ou computador desta conta. Quem estava na sala precisa do link novo.');
      }
      trocarDeSala(tokenDaConta);
    } else if (acerto === 'gravar-na-conta' && !gravandoOTokenRef.current) {
      // O link que já saiu deste navegador vira o da conta. Se não gravar, a sala funciona igual, e a próxima visita tenta de novo
      gravandoOTokenRef.current = true;
      void onTokenDaSala(tokenDaSala).catch((erro) => console.warn('O link da sala não foi salvo na conta:', erro));
    }
    // Reage à conta; o token daqui só muda por esta porta
  }, [tokenDaConta, contaRespondeu]);
  // O servidor assina o token (só quem tem login consegue), e o link leva a
  // assinatura: com ela, o convidado ganha o TURN para redes fechadas. Quem
  // opera também usa o TURN. Sem TURN no servidor, o link fica sem assinatura
  // e a sala segue no STUN, como antes.
  const [assinaturaDaSala, setAssinaturaDaSala] = useState<string | null>(null);
  useEffect(() => {
    let desta = true;
    setAssinaturaDaSala(null);
    void assinarSala(tokenDaSala).then(async (assinatura) => {
      if (!desta) return;
      setAssinaturaDaSala(assinatura);
      const servidores = await obterIceDaSala(tokenDaSala, assinatura);
      if (desta) malha.usarIce(servidores);
    });
    return () => {
      desta = false;
    };
  }, [tokenDaSala, malha]);
  const linkDaSala = `${window.location.origin}/sala/${tokenDaSala}${assinaturaDaSala ? `/${assinaturaDaSala}` : ''}`;
  /** Quem está no palco entra em todas as cenas; sair da sala tira do palco. */
  const [convidadosNoPalco, setConvidadosNoPalco] = useState<string[]>([]);
  /** Convidados cuja voz quem opera cortou do programa. Na conversa, todos seguem se ouvindo. */
  const [silenciados, setSilenciados] = useState<string[]>([]);
  /** Quem foi tirado por quem opera: a saída não precisa de aviso. */
  const tiradosRef = useRef(new Set<string>());
  /** Quem saiu da sala nesta sessão, para o painel dizer "saiu" em vez de só sumir com a pessoa. */
  const [saidasDaSala, setSaidasDaSala] = useState<{ id: string; nome: string; em: number }[]>([]);
  /** Quem chegou e quem opera ainda não viu: some ao olhar as pessoas, ou ao pôr no palco. */
  const [chegadas, setChegadas] = useState<string[]>([]);
  /** O que o leitor de tela ouve quando algo muda longe do foco: um atalho, uma chegada. */
  const [fala, setFala] = useState({ texto: '', n: 0, em: 0 });
  // Numerada, porque a mesma frase duas vezes (o canal que cai de novo) não muda o texto e não
  // seria lida; e somada à anterior quando as duas chegam juntas, que senão só a última ficava
  const falar = useCallback((texto: string) => {
    const agora = Date.now();
    setFala((f) => ({ texto: agora - f.em < 500 && f.texto ? `${f.texto} ${texto}` : texto, n: f.n + 1, em: agora }));
  }, []);
  // A lista anterior de verdade (não uma flag de "já montou", que o StrictMode engana)
  const pessoasAntesRef = useRef<PessoaDaSala[]>([]);
  // O programa e o modo, lidos no instante da saída (o efeito não depende deles)
  const saidaDaSalaRef = useRef({ noPrograma: [] as string[], direto: true, aoVivo: false });
  useEffect(() => {
    const antes = pessoasAntesRef.current;
    pessoasAntesRef.current = pessoasDaSala;
    const foram = antes.filter((a) => !pessoasDaSala.some((p) => p.id === a.id));
    // convidadosNoPalco aqui ainda é o de antes da saída: o filtro abaixo é que o atualiza
    const ficaramNoPalco = convidadosNoPalco.filter((id) => pessoasDaSala.some((p) => p.id === id)).length;
    const { noPrograma, direto: diretoAgora, aoVivo: aoVivoAgora } = saidaDaSalaRef.current;
    const avisar = !trocandoOLinkRef.current;
    trocandoOLinkRef.current = false;
    // Quem chega para no bastidor, e a coluna Pessoas pode estar fechada: o recado
    // em cima do programa fica até quem opera ver, em vez de sumir em seis segundos
    const chegaram = pessoasDaSala.filter((p) => !antes.some((a) => a.id === p.id));
    if (chegaram.length > 0) {
      setChegadas((c) => [...c, ...chegaram.map((p) => p.id)]);
      falar(chegaram.length === 1 ? `${chegaram[0].nome} chegou e espera no bastidor.` : `${chegaram.length} pessoas chegaram e esperam no bastidor.`);
    }
    for (const pessoa of avisar ? foram.filter((p) => !tiradosRef.current.has(p.id)) : []) {
      const aviso = avisoDeSaida({
        nome: pessoa.nome,
        estavaNoPalco: convidadosNoPalco.includes(pessoa.id),
        estavaNoPrograma: noPrograma.includes(pessoa.id),
        direto: diretoAgora,
        ficaramNoPalco,
        aoVivo: aoVivoAgora,
      });
      if (aviso) toast.info(aviso.titulo, aviso.frase);
    }
    setSaidasDaSala((atuais) => {
      // Quem voltou (pelo mesmo link, com outro id) deixa de constar como saída
      const semQuemVoltou = atuais.filter((s) => !pessoasDaSala.some((p) => p.nome === s.nome));
      const novas = avisar ? foram.map((p) => ({ id: p.id, nome: p.nome, em: Date.now() })) : [];
      return novas.length || semQuemVoltou.length !== atuais.length ? [...novas, ...semQuemVoltou].slice(0, 5) : atuais;
    });
    setConvidadosNoPalco((atuais) => atuais.filter((id) => pessoasDaSala.some((p) => p.id === id)));
    setSilenciados((atuais) => (atuais.every((id) => pessoasDaSala.some((p) => p.id === id)) ? atuais : atuais.filter((id) => pessoasDaSala.some((p) => p.id === id))));
    // Reage só à sala mudar; o programa e o palco são lidos no instante
  }, [pessoasDaSala]);

  const participantes: Participant[] = useMemo(
    () => [
      { id: FONTE_CAMERA, name: nome, avatarUrl: '', isLocal: true, isActive: true, hasVideo: true, hasAudio: true },
      { id: FONTE_TELA, name: 'Tela compartilhada', avatarUrl: '', isLocal: false, isScreenShare: true, isActive: true, hasVideo: true, hasAudio: false },
      ...pessoasDaSala.map((p) => ({
        id: `g-${p.id}`,
        name: p.nome,
        avatarUrl: '',
        isLocal: false,
        isActive: true,
        hasVideo: !p.semVideo,
        hasAudio: !p.mudo,
        stream: p.camera,
      })),
    ],
    [nome, pessoasDaSala],
  );

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [mudo, setMudo] = useState(false);
  const [cameraDesligada, setCameraDesligada] = useState(false);
  const [captura, setCaptura] = usePreferencia<AjustesDaCaptura>('pw_captura_do_estudio', CAPTURA_PADRAO, capturaValida);
  // Um pedido aos aparelhos de cada vez: trocar de microfone no meio de um
  // ajuste de som deixava duas trilhas abertas, e o stream com a trilha parada
  const [aplicandoCaptura, setAplicandoCaptura] = useState(false);
  const aplicandoRef = useRef(false);
  // A trilha de áudio é trocada dentro do mesmo stream (a câmera não pisca);
  // isto refaz a leitura das trilhas e o medidor do ladrilho
  const [versaoDoAudio, setVersaoDoAudio] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const telaRef = useRef<MediaStream | null>(null);
  streamRef.current = localStream;
  telaRef.current = screenStream;
  // Um pedido que volta depois de sair do estúdio fecha o que abriu, em vez de
  // deixar o microfone ligado no Painel
  const noEstudioRef = useRef(false);

  // Câmera e microfone só no estúdio: pedidos ao entrar, desligados ao sair.
  //
  // Um pedido só por entrada no estúdio. O StrictMode desmonta e remonta na
  // hora, e antes cada montagem abria o seu pedido: encerrar o primeiro
  // derrubava a captura do aparelho que o segundo tinha herdado, e a câmera
  // chegava com a trilha já terminada (ended, sem nenhum stop nela). Agora a
  // desmontagem só AGENDA o encerramento; uma remontagem logo em seguida o
  // cancela e segue com o mesmo pedido, e só a saída de verdade fecha tudo.
  const pedidoDaCaptura = useRef<Promise<MediaStream | null> | null>(null);
  const encerramento = useRef<number | null>(null);
  // Por que cada aparelho não veio: a frase do Preparar diz o conserto certo,
  // e os ladrilhos e o "Entrar ao vivo" não fingem que está tudo ligado
  const [falhas, setFalhas] = useState<{ camera: FalhaDoAparelho | null; microfone: FalhaDoAparelho | null }>({ camera: null, microfone: null });
  // Enquanto o navegador mostra o pedido de permissão, não há trilha nem falha:
  // o Preparar e os ladrilhos dizem que estão esperando, sem oferecer "Tentar de novo"
  const [esperandoAparelhos, setEsperandoAparelhos] = useState(true);
  const pedirAparelhos = () =>
    pedirCaptura(restricoesDeVideo(captura), restricoesDeAudio(captura)).then((r) => {
      if (noEstudioRef.current) setFalhas({ camera: r.falhaDaCamera, microfone: r.falhaDoMicrofone });
      if (r.falhaDaCamera || r.falhaDoMicrofone) console.warn('Aparelhos que não vieram:', { camera: r.falhaDaCamera, microfone: r.falhaDoMicrofone });
      return r.stream;
    });
  useEffect(() => {
    noEstudioRef.current = true;
    if (encerramento.current !== null) {
      window.clearTimeout(encerramento.current);
      encerramento.current = null;
    }
    let desta = true;
    pedidoDaCaptura.current ??= pedirAparelhos();
    void pedidoDaCaptura.current.then((stream) => {
      if (!desta) return;
      setEsperandoAparelhos(false);
      if (stream) setLocalStream(stream);
    });
    return () => {
      desta = false;
      noEstudioRef.current = false;
      encerramento.current = window.setTimeout(() => {
        encerramento.current = null;
        const pedido = pedidoDaCaptura.current;
        pedidoDaCaptura.current = null;
        // O pedido pode ainda não ter voltado: o que ele abrir é fechado ao chegar
        void pedido?.then((stream) => stream?.getTracks().forEach((t) => t.stop()));
        streamRef.current?.getTracks().forEach((t) => t.stop());
        telaRef.current?.getTracks().forEach((t) => t.stop());
      }, 0);
    };
  }, []);

  // Tentar de novo depois de liberar no cadeado (ou de fechar o programa que
  // prendia a câmera): fecha o que veio e pede os dois de novo, no mesmo estúdio
  const [tentandoAparelhos, setTentandoAparelhos] = useState(false);
  const tentarAparelhosDeNovo = async () => {
    if (tentandoAparelhos) return;
    setTentandoAparelhos(true);
    try {
      // O pedido de quando entrou primeiro: correr junto dele deixava trilhas órfãs, acesas
      await pedidoDaCaptura.current;
      if (!comecarPedido()) return;
      try {
        const atual = streamRef.current;
        const viva = (t: MediaStreamTrack) => t.readyState === 'live';
        const faltaVideo = !atual?.getVideoTracks().some(viva);
        const faltaAudio = !atual?.getAudioTracks().some(viva);
        if (!faltaVideo && !faltaAudio) return;
        // Só o que falta: as trilhas vivas seguem, e a voz não some no ar
        const r = await pedirCaptura(faltaVideo ? restricoesDeVideo(captura) : false, faltaAudio ? restricoesDeAudio(captura) : false);
        if (pedidoVencido(atual, r.stream)) return;
        setFalhas({ camera: faltaVideo ? r.falhaDaCamera : null, microfone: faltaAudio ? r.falhaDoMicrofone : null });
        if (!r.stream) return;
        // Um stream novo com as vivas e as que chegaram: os monitores e a malha releem
        const novo = new MediaStream([...(atual?.getTracks().filter(viva) ?? []), ...r.stream.getTracks()]);
        pedidoDaCaptura.current = Promise.resolve(novo);
        setLocalStream(novo);
      } finally {
        acabarPedido();
      }
    } finally {
      setTentandoAparelhos(false);
    }
  };

  // Mudo e câmera desligada valem em qualquer trilha, inclusive a que chega
  // depois de um pedido em andamento: com o valor do clique, uma trilha nova
  // podia entrar ligada com o ladrilho dizendo "Microfone mudo"
  useEffect(() => {
    localStream?.getAudioTracks().forEach((t) => (t.enabled = !mudo));
    localStream?.getVideoTracks().forEach((t) => (t.enabled = !cameraDesligada));
  }, [localStream, mudo, cameraDesligada, versaoDoAudio]);

  const alternarMicrofone = () => {
    const proximo = !mudo;
    localStream?.getAudioTracks().forEach((t) => (t.enabled = !proximo));
    setMudo(proximo);
  };

  const alternarCamera = () => {
    const proxima = !cameraDesligada;
    localStream?.getVideoTracks().forEach((t) => (t.enabled = !proxima));
    setCameraDesligada(proxima);
  };

  /** O pedido acabou num estúdio que já fechou, ou noutro stream: o que ele abriu é fechado. */
  const pedidoVencido = (stream: MediaStream | null, abertos: MediaStream | null) => {
    if (noEstudioRef.current && streamRef.current === stream) return false;
    abertos?.getTracks().forEach((t) => t.stop());
    return true;
  };

  const comecarPedido = () => {
    if (aplicandoRef.current) return false;
    aplicandoRef.current = true;
    setAplicandoCaptura(true);
    return true;
  };
  const acabarPedido = () => {
    aplicandoRef.current = false;
    setAplicandoCaptura(false);
    setVersaoDoAudio((n) => n + 1);
  };

  // O aparelho que a trilha usa de verdade, e não o último pedido: um pedido
  // que falhou não muda o aparelho em uso
  const aparelhoDe = (trilha: MediaStreamTrack | undefined) => trilha?.getSettings().deviceId || undefined;

  // Trocar de aparelho pede um stream novo só com o que mudou e troca a trilha
  const escolherAparelho = async (tipo: 'audio' | 'video', deviceId: string) => {
    const stream = streamRef.current;
    if (!comecarPedido()) return;
    let novo: MediaStream | null = null;
    try {
      // Só os tipos que ainda funcionam, mais o escolhido: sem webcam (ou com ela
      // desligada no meio), pedir vídeo junto da troca de microfone falhava
      // inteiro, e não dava para trocar
      const viva = (t: MediaStreamTrack) => t.readyState === 'live';
      const comVideo = tipo === 'video' || !!stream?.getVideoTracks().some(viva);
      const comAudio = tipo === 'audio' || !!stream?.getAudioTracks().some(viva);
      novo = await navigator.mediaDevices.getUserMedia({
        video: comVideo ? restricoesDeVideo(captura, tipo === 'video' ? deviceId : aparelhoDe(stream?.getVideoTracks()[0])) : false,
        audio: comAudio ? restricoesDeAudio(captura, tipo === 'audio' ? deviceId : aparelhoDe(stream?.getAudioTracks()[0])) : false,
      });
      if (pedidoVencido(stream, novo)) return;
      stream?.getTracks().forEach((t) => t.stop());
      setFalhas((f) => ({ camera: comVideo ? null : f.camera, microfone: comAudio ? null : f.microfone }));
      setLocalStream(novo);
    } catch (err) {
      console.warn('Não foi possível trocar de aparelho:', err);
      toast.info('O aparelho não respondeu', 'Confira se ele está ligado e se outro programa não o está usando.');
    } finally {
      acabarPedido();
    }
  };

  // A qualidade da câmera muda a trilha de vídeo que já existe
  // (applyConstraints). O processamento do som não muda numa trilha aberta em
  // todo navegador, então a trilha de áudio é trocada por uma nova, no mesmo
  // stream: os monitores seguem com o mesmo vídeo, sem piscar.
  const mudarCaptura = async (proxima: AjustesDaCaptura) => {
    const stream = streamRef.current;
    const anterior = captura;
    if (!stream) {
      setCaptura(proxima);
      return;
    }
    // Trocar o processamento fecha e reabre o microfone (o Chrome exige): no ar
    // ou gravando, a voz some por um instante — e isso se pergunta antes
    const mudaOSom =
      proxima.reducaoDeRuido !== anterior.reducaoDeRuido ||
      proxima.cancelamentoDeEco !== anterior.cancelamentoDeEco ||
      proxima.ganhoAutomatico !== anterior.ganhoAutomatico;
    if (mudaOSom && stream.getAudioTracks()[0] && (faseDoAr !== 'parada' || gravacaoRef.current)) {
      const ok = await confirm({
        title: 'Mudar o som agora?',
        description: `Para trocar o processamento, o microfone fecha e abre de novo: a sua voz some por um instante ${faseDoAr !== 'parada' ? 'na live' : 'na gravação'}.`,
        confirmLabel: 'Mudar agora',
        cancelLabel: 'Deixar para depois',
      });
      if (!ok) return;
    }
    if (!comecarPedido()) return;
    setCaptura(proxima);
    try {
      const video = stream.getVideoTracks()[0];
      if (video && (proxima.resolucao !== anterior.resolucao || proxima.quadros !== anterior.quadros)) {
        await video.applyConstraints(restricoesDeVideo(proxima, aparelhoDe(video)));
      }
      const somMudou =
        proxima.reducaoDeRuido !== anterior.reducaoDeRuido ||
        proxima.cancelamentoDeEco !== anterior.cancelamentoDeEco ||
        proxima.ganhoAutomatico !== anterior.ganhoAutomatico;
      const audioAntigo = stream.getAudioTracks()[0];
      if (!somMudou || !audioAntigo || pedidoVencido(stream, null)) return;

      // A trilha velha fecha antes: com ela aberta, o Chrome dá à nova o
      // processamento da captura que já existe, e o pedido não vale
      const microfone = aparelhoDe(audioAntigo);
      audioAntigo.stop();
      stream.removeTrack(audioAntigo);
      const pedir = (ajustes: AjustesDaCaptura) =>
        navigator.mediaDevices.getUserMedia({ audio: restricoesDeAudio(ajustes, microfone) }).catch(() => null);
      let som = await pedir(proxima);
      // O pedido novo falhou: o microfone volta como estava, em vez de ficar mudo
      const voltou = !som;
      if (!som) {
        setCaptura(anterior);
        som = await pedir(anterior);
      }
      if (pedidoVencido(stream, som)) return;
      if (!som) {
        toast.info('O microfone parou', 'Ele não voltou depois do ajuste. Escolha-o de novo na seta ao lado do botão Microfone, ou saia e entre no estúdio.');
        return;
      }
      som.getAudioTracks().forEach((t) => stream.addTrack(t));
      if (voltou) toast.info('O microfone não aceitou o ajuste', 'Ele voltou como estava.');
    } catch (err) {
      console.warn('A câmera ou o microfone não aceitou o ajuste:', err);
      toast.info('O aparelho não aceitou o ajuste', 'O painel mostra o que ele está entregando agora.');
    } finally {
      acabarPedido();
    }
  };
  const leitura = lerCaptura(localStream);

  // A malha vive com o estúdio; a câmera, a tela e o estado (mudo, sem vídeo) a seguem
  useEffect(() => {
    malha.entrar();
    return () => malha.sair();
  }, [malha]);
  useEffect(() => malha.setCamera(localStream), [malha, localStream, versaoDoAudio]);
  useEffect(() => malha.setTela(screenStream), [malha, screenStream]);
  useEffect(() => malha.setEstado({ mudo, semVideo: cameraDesligada }), [malha, mudo, cameraDesligada]);

  // ── Cenas, preview e programa ─────────────────────────────────────────────
  // A mesa de corte (preview + Corte/Fusão) é a preferência de quem produz;
  // o padrão é o modo DIRETO, como nas referências: o que muda entra no
  // programa na hora, e o preview nem aparece
  const [monitores, setMonitores] = usePreferencia('pw_monitores_do_estudio', { sempreDois: false }, (m) => ({
    sempreDois: m.sempreDois === true,
  }));
  const direto = !monitores.sempreDois;
  const [idDaCena, setIdDaCena] = useState(CENA_INICIAL.id);
  const cena = cenaPeloId(idDaCena) ?? CENA_INICIAL;
  // No modo direto a troca de cena entra com a fusão; o resto entra seco
  const transicaoPendenteRef = useRef<Transicao | null>(null);
  const escolherCena = (c: Cena) => {
    transicaoPendenteRef.current = 'fusao';
    setIdDaCena(c.id);
  };
  const porNoPalco = (id: string, entra: boolean) => {
    setConvidadosNoPalco((atuais) => (entra ? [...atuais.filter((x) => x !== id), id] : atuais.filter((x) => x !== id)));
    setChegadas((c) => c.filter((x) => x !== id));
    // A cena fica a mesma e se ajusta: ele entra ao lado de quem já está nela (caixasComConvidados), com a fusão
    transicaoPendenteRef.current = 'fusao';
  };
  const silenciar = (id: string, cala: boolean) =>
    setSilenciados((atuais) => (cala ? [...atuais.filter((x) => x !== id), id] : atuais.filter((x) => x !== id)));

  const [cardDaCamera, setCardDaCamera] = useState<GeometriaDoCard>(lerCardSalvo);
  useEffect(() => salvarCard(cardDaCamera), [cardDaCamera]);

  const [ajustes, setAjustes] = usePreferencia<AjustesDaCamera>('pw_ajustes_da_camera', AJUSTES_PADRAO, (a) =>
    dentroDoQuadro({ ...a, croma: { ...AJUSTES_PADRAO.croma, ...a.croma } }),
  );
  const [escolha, setEscolha] = usePreferencia<EscolhaDosGraficos>('pw_graficos_do_estudio', ESCOLHA_INICIAL, (e) => ({
    ...e,
    // O que estava no preview não volta sozinho: cada visita começa sem gráficos
    bannerId: null,
    tickerId: null,
    cronometro: { ...e.cronometro, noPreview: false },
  }));
  // O QR code é da conta, como a mídia: outra conta no mesmo navegador não vê o link nem o preço
  const [qr, setQr] = usePreferencia<QrDoEstudio>(`pw_qr_do_estudio_${usuario.uid}`, QR_INICIAL, (q) => ({ ...q, noPreview: false }));
  const [clipeNoPreview, setClipeNoPreview] = useState<ClipeNoPalco | null>(null);
  const apresentacao = useApresentacao();
  const [apresentacaoNoPreview, setApresentacaoNoPreview] = useState<ApresentacaoNoPalco | null>(null);
  const [comentarioFixado, setComentarioFixado] = useState<Comment | null>(null);
  const [relogio, setRelogio] = useState<RelogioDoCronometro>(() => relogioParado(300));

  // Quando o cronômetro chega a zero, ele para em 0:00
  useEffect(() => {
    if (relogio.fimEm === null) return;
    const falta = relogio.fimEm - Date.now();
    const id = window.setTimeout(() => setRelogio((r) => ({ ...r, fimEm: null, restante: 0 })), Math.max(0, falta));
    return () => window.clearTimeout(id);
  }, [relogio.fimEm]);

  // Banners e tickers da conta, salvos com a confirmação do banco
  const banners = useListaDaConta(usuario.uid, subscribeBanners, salvarBanners);
  const tickers = useListaDaConta(usuario.uid, subscribeTickers, salvarTickers);

  // O que o preview mostra: o conteúdo das escolhas. O id vai junto só para
  // os painéis dizerem onde cada item está
  const graficosDoPreview: GraficosDoPalco = useMemo(() => {
    const banner = escolha.bannerId ? banners.itens.find((b) => b.id === escolha.bannerId) : undefined;
    const ticker = escolha.tickerId ? tickers.itens.find((t) => t.id === escolha.tickerId) : undefined;
    const link = normalizarLink(qr.link);
    return {
      cor,
      logo: midia.ativas.logo ? { url: midia.ativas.logo, ...escolha.logo } : null,
      banner: banner ? { id: banner.id, titulo: banner.text, subtitulo: banner.subtitle ?? '', posicao: escolha.bannerPosicao } : null,
      ticker: ticker
        ? { id: ticker.id, texto: ticker.text, selo: ticker.badgeText ?? '', velocidade: escolha.tickerVelocidade, direcao: escolha.tickerDirecao }
        : null,
      qr: qr.noPreview && link ? { url: link, titulo: qr.titulo.trim(), preco: qr.preco.trim(), canto: qr.canto, tamanho: qr.tamanho } : null,
      cronometro: escolha.cronometro.noPreview ? { titulo: escolha.cronometro.titulo.trim() } : null,
    };
  }, [cor, midia.ativas.logo, escolha, banners.itens, tickers.itens, qr]);

  const estadoDoPreview: StudioSceneState = {
    sceneId: cena.id,
    layout: cena.layout,
    activeParticipantIds: [...cena.fontes, ...convidadosNoPalco.map((id) => `g-${id}`)],
    cardDaCamera,
    activeBackground: midia.ativas.fundo,
    activeOverlay: midia.ativas.sobreposicao,
    pinnedComment: comentarioFixado,
    graficos: graficosDoPreview,
    clipe: clipeNoPreview,
    apresentacao: apresentacaoNoPreview,
  };

  // O programa começa na cena inicial, sem gráficos: o que o preview já traz entra pelo corte
  const [programa, setPrograma] = useState<StudioSceneState>(() => ({
    sceneId: CENA_INICIAL.id,
    layout: CENA_INICIAL.layout,
    activeParticipantIds: CENA_INICIAL.fontes,
    cardDaCamera,
    activeBackground: '',
    activeOverlay: '',
    pinnedComment: null,
    graficos: graficosVazios(cor),
    clipe: null,
    apresentacao: null,
  }));
  // O clipe do programa toca num player só (lib/playerDoClipe). Na fusão, o
  // compositor dissolve o programa que sai, desenhando-o pelo player dele.
  const [player, setPlayer] = useState<PlayerDoClipe | null>(null);
  const playerRef = useRef<PlayerDoClipe | null>(null);
  playerRef.current = player;
  const [programaQueSai, setProgramaQueSai] = useState<SaidaDaFusao | null>(null);
  // Tocar, pausar, chegar ao fim e o navegador recusar mudam o que a Mídia diz do clipe
  const [, setMudancasDoPlayer] = useState(0);
  useEffect(() => {
    if (!player) return;
    const mudou = () => setMudancasDoPlayer((n) => n + 1);
    EVENTOS_DO_PLAYER.forEach((evento) => player.video.addEventListener(evento, mudou));
    return () => EVENTOS_DO_PLAYER.forEach((evento) => player.video.removeEventListener(evento, mudou));
  }, [player]);
  const mudancas = mudancasNoCorte(programa, estadoDoPreview);
  const temMudanca = mudancas.length > 0;
  // O clipe ou a apresentação no preview ocupam o lugar da tela: com um deles, a cena com tela tem o que mostrar
  const temTela = !!screenStream || !!clipeNoPreview || !!apresentacaoNoPreview;
  // Uma cena com tela e nada no lugar dela não vai ao programa: iria uma moldura vazia
  const faltaATela = precisaDaTela(cena) && !temTela;
  // No modo direto há um monitor só, sempre; a mesa de corte mostra os dois
  const monitorUnico = direto;

  // Corte: o preview vai ao programa na hora. Fusão: o programa que sai fica
  // por cima e some em DURACAO_DA_FUSAO.
  const fusaoRef = useRef<number | null>(null);
  const saindoRef = useRef<PlayerDoClipe | null>(null);

  // Ao sair do estúdio, o clipe para e os arquivos são soltos
  useEffect(
    () => () => {
      if (fusaoRef.current) window.clearTimeout(fusaoRef.current);
      if (saindoRef.current) soltarPlayer(saindoRef.current);
      if (playerRef.current) soltarPlayer(playerRef.current);
    },
    [],
  );

  const cortar = (transicao: Transicao) => {
    if (faltaATela) return;
    if (fusaoRef.current) window.clearTimeout(fusaoRef.current);
    // Um player que ainda saía de uma fusão anterior já pode ser solto
    if (saindoRef.current && saindoRef.current !== playerRef.current) soltarPlayer(saindoRef.current);
    saindoRef.current = null;

    const entra = estadoDoPreview;
    const atual = playerRef.current;
    // O mesmo clipe segue no mesmo player, de onde está; outro clipe começa do zero num player novo
    const proximo = entra.clipe ? (atual?.id === entra.clipe.id ? atual : criarPlayer(entra.clipe)) : null;
    const sai = atual && atual !== proximo ? atual : null;
    if (proximo) ajustarPlayer(proximo, entra);
    if (sai) sai.video.pause();

    if (transicao === 'fusao') {
      setProgramaQueSai({ estado: programa, player: atual, inicioEm: performance.now() });
      saindoRef.current = sai;
      fusaoRef.current = window.setTimeout(() => {
        setProgramaQueSai(null);
        fusaoRef.current = null;
        if (saindoRef.current) soltarPlayer(saindoRef.current);
        saindoRef.current = null;
      }, DURACAO_DA_FUSAO);
    } else {
      setProgramaQueSai(null);
      if (sai) soltarPlayer(sai);
    }
    setPlayer(proximo);
    setPrograma(entra);
  };

  // O corte do modo direto: qualquer divergência do preview vai ao programa
  // no instante em que aparece — com a fusão quando veio de uma troca de
  // cena (o clique dela pediu), seca para o resto (gráficos, card, fundo),
  // como nas referências. Sem lista de dependências de propósito: a
  // divergência é recalculada a cada render, e o corte a zera no mesmo.
  useEffect(() => {
    if (!direto) {
      transicaoPendenteRef.current = null;
      return;
    }
    if (!temMudanca || faltaATela) return;
    const transicao = transicaoPendenteRef.current ?? 'corte';
    transicaoPendenteRef.current = null;
    cortar(transicao);
  });

  // ── Tela compartilhada ────────────────────────────────────────────────────
  const cenaDoPreviewRef = useRef(cena);
  cenaDoPreviewRef.current = cena;
  // O clipe ou a apresentação no lugar da tela: com um deles, a cena com tela continua tendo o que mostrar
  const substitutoRef = useRef(!!clipeNoPreview || !!apresentacaoNoPreview);
  substitutoRef.current = !!clipeNoPreview || !!apresentacaoNoPreview;

  // Parar a tela pelo ladrilho ou pelo "Parar compartilhamento" do navegador.
  // Se o preview dependia dela (e não há um clipe no lugar), volta para a câmera.
  const pararTela = () => {
    telaRef.current?.getTracks().forEach((t) => t.stop());
    setScreenStream(null);
    if (precisaDaTela(cenaDoPreviewRef.current) && !substitutoRef.current) escolherCena(CENA_INICIAL);
  };

  // A cena que "Repor como estava" não pôde trazer sem a tela: entra quando a tela chegar
  const cenaAEsperaDaTelaRef = useRef<string | null>(null);

  const alternarTela = async () => {
    if (screenStream) {
      pararTela();
      return;
    }
    // Cancelar o seletor do navegador não muda nada
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true }).catch(() => null);
    if (!stream) return;
    const esperada = cenaPeloId(cenaAEsperaDaTelaRef.current ?? undefined);
    cenaAEsperaDaTelaRef.current = null;
    setClipePedido(null);
    setScreenStream(stream);
    stream.getVideoTracks()[0]?.addEventListener('ended', pararTela);
    // A tela entra no preview, pronta para o corte. Se o preview já tem uma
    // cena com tela (a que esperava por ela), fica a que foi escolhida
    if (precisaDaTela(cenaDoPreviewRef.current)) return;
    const comTela = esperada ?? cenaPeloId('cena-tela-e-camera');
    if (comTela) escolherCena(comTela);
  };

  // Um clipe ou a apresentação entra no lugar da tela, um de cada vez: se a
  // cena do preview não usa a tela, vai para a cena Tela
  const irParaUmaCenaComTela = () => {
    if (precisaDaTela(cena)) return;
    const soTela = cenaPeloId('cena-tela');
    if (soTela) escolherCena(soTela);
  };
  // Tirar o clipe ou a apresentação é como parar a tela: sem outra coisa no lugar,
  // a cena volta para a câmera. Sem isto o corte esperava por uma tela, e o que
  // se tirou seguia no programa (um clipe excluído, no último quadro).
  const semNadaNaTela = () => {
    if (precisaDaTela(cena) && !screenStream) escolherCena(CENA_INICIAL);
  };
  // O clipe pedido que ainda está chegando da conta. Mora aqui, e não no painel dos
  // clipes: ir aos slides desmonta o painel, e o clipe nunca entrava
  const [clipePedido, setClipePedido] = useState<string | null>(null);
  const porClipe = (clipe: ClipeNoPalco | null) => {
    setClipePedido(null);
    setClipeNoPreview(clipe);
    if (!clipe) {
      if (!apresentacaoNoPreview) semNadaNaTela();
      return;
    }
    setApresentacaoNoPreview(null);
    irParaUmaCenaComTela();
  };
  // Chegou: entra. Não veio, ou saiu da lista: o pedido acaba, e a linha dele diz por quê
  useEffect(() => {
    if (!clipePedido) return;
    const clipe = midia.itens.clipe.find((c) => c.id === clipePedido);
    if (clipe?.url) porClipe({ id: clipe.id, nome: clipe.nome, url: clipe.url });
    else if (!clipe || clipe.chegada === 'falhou') setClipePedido(null);
  }, [clipePedido, midia.itens.clipe]);
  const porApresentacao = (entra: boolean) => {
    setClipePedido(null);
    const aberta = apresentacao.aberta;
    if (!entra || !aberta) {
      setApresentacaoNoPreview(null);
      if (!clipeNoPreview) semNadaNaTela();
      return;
    }
    setApresentacaoNoPreview({ id: aberta.id, nome: aberta.nome });
    setClipeNoPreview(null);
    irParaUmaCenaComTela();
  };

  const bloqueio: BloqueioDoCorte | null = faltaATela
    ? {
        motivo: `A cena “${cena.nome}” precisa da tela compartilhada, e nenhuma tela está chegando.`,
        acao: navigator.mediaDevices?.getDisplayMedia
          ? { rotulo: 'Compartilhar tela', onClick: () => void alternarTela() }
          : { rotulo: 'Voltar à câmera', onClick: () => escolherCena(CENA_INICIAL) },
      }
    : null;

  // No modo direto a cena sem tela nem chega a entrar: o clique explica e aponta o conserto
  const escolherCenaDaMesa = (c: Cena) => {
    cenaAEsperaDaTelaRef.current = null;
    if (direto && precisaDaTela(c) && !temTela) {
      toast.info('Essa cena precisa da tela', 'Compartilhe a tela, ou ponha slides ou um clipe no lugar dela, em Apresentar.');
      return;
    }
    escolherCena(c);
  };

  // ── Roteiro e teleprompter ────────────────────────────────────────────────
  const roteiro = useRoteiro(webinar?.id ?? 'geral');
  // A velocidade, o tamanho e o espelho ficam guardados; tocar e a janela começam desligados
  const [preferencias, setPreferencias] = usePreferencia('pw_teleprompter', {
    velocidade: TELEPROMPTER_INICIAL.velocidade,
    tamanho: TELEPROMPTER_INICIAL.tamanho,
    espelhar: TELEPROMPTER_INICIAL.espelhar,
  });
  const [teleprompter, setTeleprompter] = useState<EstadoDoTeleprompter>(() => ({ ...TELEPROMPTER_INICIAL, ...preferencias }));
  useEffect(
    () => setPreferencias({ velocidade: teleprompter.velocidade, tamanho: teleprompter.tamanho, espelhar: teleprompter.espelhar }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teleprompter.velocidade, teleprompter.tamanho, teleprompter.espelhar],
  );
  const progresso = useRef(0);

  // A janela do teleprompter é pedida no clique (o navegador só abre janelas
  // dentro do gesto) e fechada ao sair do estúdio
  const [janelaAberta, setJanelaAberta] = useState<JanelaAberta | null>(null);
  const janelaRef = useRef<JanelaAberta | null>(null);
  janelaRef.current = janelaAberta;
  useEffect(() => () => janelaRef.current?.janela.close(), []);

  const abrirJanela = async () => {
    const aberta = await abrirJanelaDoTeleprompter();
    if (!aberta) {
      toast.info('A janela do teleprompter não abriu', 'O navegador bloqueou a janela. Permita janelas deste site e tente de novo.');
      return;
    }
    setJanelaAberta(aberta);
    setTeleprompter((t) => ({ ...t, janela: true }));
  };
  const janelaFechada = () => {
    setJanelaAberta(null);
    setTeleprompter((t) => ({ ...t, janela: false, tocando: false }));
  };
  const fecharJanela = () => {
    janelaRef.current?.janela.close();
    janelaFechada();
  };

  // ── O painel da ferramenta aberta ─────────────────────────────────────────
  const [ferramenta, setFerramenta] = useState<Ferramenta>(FERRAMENTA_INICIAL);
  const [mostrarGuias, setMostrarGuias] = useState(false);

  // ── O programa em vídeo (lib/palco) ───────────────────────────────────────
  // O canvas do compositor É o monitor de programa: o que o operador vê é o
  // que a gravação baixa e a transmissão enviará. Nasce passivo e liga no
  // efeito, porque o StrictMode cria e descarta uma instância a mais.
  const [compositor] = useState(() => new CompositorDoPrograma());

  // ── A gravação local: o vídeo composto num arquivo baixado ───────────────
  const [gravacao, setGravacao] = useState<GravacaoEmCurso | null>(null);
  const gravacaoRef = useRef<GravacaoEmCurso | null>(null);
  gravacaoRef.current = gravacao;
  const baixar = (arquivo: Blob) => {
    try {
      return baixarGravacao(arquivo);
    } catch (erro) {
      console.error('O download da gravação falhou:', erro);
      return null;
    }
  };
  const pararEGuardar = async () => {
    const atual = gravacaoRef.current;
    if (!atual) return;
    // O ref zera já: sair do estúdio logo depois não pede um segundo arquivo
    gravacaoRef.current = null;
    setGravacao(null);
    const arquivo = await atual.parar();
    if (!arquivo) {
      toast.error('Nada foi gravado', 'O navegador não entregou nenhum trecho do programa. Grave de novo.');
      return;
    }
    // O app não sabe se o download terminou (o navegador pode perguntar onde
    // salvar): diz que começou e deixa baixar de novo enquanto o aviso está aberto
    const deNovo = { label: 'Baixar de novo', onClick: () => void baixar(arquivo) };
    const nome = baixar(arquivo);
    if (nome) toast.info('Gravação pronta', `O download de ${nome} começou.`, deNovo);
    else toast.error('O download não começou', 'O navegador não baixou a gravação.', deNovo);
  };
  const comecando = useRef(false);
  const alternarGravacao = async () => {
    if (gravacaoRef.current) {
      void pararEGuardar();
      return;
    }
    if (!compositor.stream || comecando.current) return;
    comecando.current = true;
    try {
      // O clique é o gesto que libera o som; sem ele, grava só a imagem e diz isso
      const comSom = await compositor.prepararSom();
      if (!compositor.stream) return;
      const nova = comecarGravacao(compositor.stream, {
        comSom,
        aoParar: (erro) => {
          if (gravacaoRef.current !== nova) return;
          console.error('A gravação parou sozinha:', erro);
          toast.error('A gravação parou', 'O navegador interrompeu a gravação. O que foi gravado até aqui vai ser baixado.');
          void pararEGuardar();
        },
      });
      gravacaoRef.current = nova;
      setGravacao(nova);
      if (!comSom) toast.info('Gravando sem som', 'O navegador não liberou o áudio. A imagem do programa está sendo gravada.');
    } catch (erro) {
      console.error('A gravação não começou:', erro);
      toast.error('A gravação não começou', 'Este navegador não conseguiu gravar o programa. Tente no Chrome ou no Edge atualizados.');
    } finally {
      comecando.current = false;
    }
  };
  // Uma gravação que não recebe nada há segundos travou: melhor saber agora que no fim da live
  useEffect(() => {
    if (!gravacao) return;
    let avisou = false;
    const id = window.setInterval(() => {
      if (avisou || Date.now() - gravacao.ultimoPedacoEm() < 5000) return;
      avisou = true;
      toast.error('A gravação não está recebendo nada', 'Nenhum trecho chega ao arquivo há alguns segundos. Pare e grave de novo.');
    }, 2000);
    return () => window.clearInterval(id);
  }, [gravacao, toast]);
  // Fechar ou recarregar a aba gravando perderia tudo: o navegador pergunta antes
  useEffect(() => {
    if (!gravacao) return;
    const avisar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault();
      evento.returnValue = ''; // o Safari e os Chromes antigos só perguntam com isto
    };
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [gravacao]);
  // ── A transmissão: o programa vai aos canais ─────────────────────────────
  // Pedir à API (que registra e assina o bilhete), abrir o motor, mandar o
  // vídeo. O estado de cada canal vem do motor e mora aqui para a barra e
  // os recados; o carmim do ar só acende com um canal de fato no ar.
  const [faseDoAr, setFaseDoAr] = useState<'parada' | 'entrando' | 'no-ar' | 'encerrando'>('parada');
  const [transmissao, setTransmissao] = useState<LiveEmCurso | null>(null);
  // O ref é a verdade entre um render e outro: é preenchido antes do setState
  // (um fim que chega nesse meio tempo não pode se perder) e zerado por quem
  // encerra (o setState vem depois e não o repõe)
  const transmissaoRef = useRef<LiveEmCurso | null>(null);
  /** O estúdio ainda está montado: uma transmissão que só chegou depois de sair é encerrada na hora. */
  const montadoRef = useRef(true);
  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);
  const canaisProntos = canais.filter((d) => d.selected && estadoDoCanal(d) === 'pronto');
  // Sem o motor no servidor, nenhum canal adianta: esse impedimento vem antes
  const transmissaoDisponivel = useTransmissaoDisponivel();
  const impedimento = impedimentoDoAr({
    transmissaoDisponivel,
    contaSemPlano,
    canaisProntos: canaisProntos.length,
    algumLigado: canais.some((d) => d.selected),
  });
  // Só quando o impedimento é o plano (a ordem é a de impedimentoDoAr): os outros se resolvem em Canais
  const verPlanos = contaSemPlano && transmissaoDisponivel !== false ? onVerPlanos : undefined;
  const canaisNoAr = transmissao?.canais.filter((c) => c.estado === 'no-ar').length ?? 0;
  const canaisQueDesistiram = transmissao?.canais.filter((c) => c.estado === 'falhou').length ?? 0;
  // Um canal "conectando" vira "sem resposta" com o tempo, sem evento do motor:
  // enquanto algum não estiver no ar, a barra se relê a cada segundo
  const [agoraDaLive, setAgoraDaLive] = useState(() => Date.now());
  const algumForaDoAr = !!transmissao?.canais.some((c) => c.estado === 'conectando' || c.estado === 'reconectando');
  useEffect(() => {
    if (!algumForaDoAr) return;
    const id = window.setInterval(() => setAgoraDaLive(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [algumForaDoAr]);
  const canaisComProblema = transmissao ? resumoDosCanais(transmissao.canais, agoraDaLive).comProblema : 0;
  // No ar, "os canais" são os desta live (o que o motor diz de cada um); fora, o formulário de Canais
  const [canaisDaLiveAbertos, setCanaisDaLiveAbertos] = useState(false);
  useEffect(() => {
    if (!transmissao) setCanaisDaLiveAbertos(false);
  }, [transmissao]);
  // Fora do ar, com canal pronto, "Ver" mostra quem vai receber; sem nenhum pronto, o formulário
  const [revendoCanais, setRevendoCanais] = useState(false);
  const abrirCanais = () => (transmissao ? setCanaisDaLiveAbertos(true) : canaisProntos.length > 0 ? setRevendoCanais(true) : onCanais());
  // Tirar um canal que está no ar corta o público dele: pergunta antes. Um que só tentava, sai direto
  const tirarCanalDaLive = async (id: string) => {
    const canal = transmissaoRef.current?.canais.find((c) => c.id === id);
    if (!canal) return false;
    if (canal.estado === 'no-ar') {
      const ok = await confirm({
        title: `Tirar ${canal.nome} da live?`,
        description: `O público de ${canal.nome} deixa de receber a live agora, e ele não volta nesta transmissão. Os outros canais seguem.`,
        confirmLabel: 'Tirar da live',
        destructive: true,
      });
      if (!ok) return false;
    }
    const atual = transmissaoRef.current;
    if (!atual) return false;
    atual.curso.tirar(id);
    return true;
  };
  const aoVivo = faseDoAr !== 'parada' && canaisNoAr > 0;

  // ── A resolução da saída (gravação E live) ───────────────────────────────
  // 720p por padrão; 1080p escala o MESMO desenho (o compositor multiplica a
  // base). Só troca com a saída parada: mudar o tamanho do canvas no meio
  // quebraria o MediaRecorder da gravação e o da transmissão.
  const [resolucao, setResolucao] = usePreferencia<{ saida: ResolucaoDoPrograma }>('pw_resolucao_do_programa', { saida: '720p' }, (r) => ({
    saida: r.saida === '1080p' ? '1080p' : '720p',
  }));
  useEffect(() => {
    compositor.setResolucao(resolucao.saida === '1080p' ? 1.5 : 1);
  }, [compositor, resolucao]);
  const mudarResolucao = (saida: ResolucaoDoPrograma) => {
    if (saida === resolucao.saida) return;
    if (gravacao || faseDoAr !== 'parada') {
      toast.info('A saída está em uso', 'Pare a gravação e a transmissão antes de trocar a resolução.');
      return;
    }
    setResolucao({ saida });
  };

  // A última tentativa que não entrou no ar: fica na barra e no Preparar até a próxima,
  // em vez de só num aviso de seis segundos
  const [falhaAoEntrar, setFalhaAoEntrar] = useState<string | null>(null);
  // Uma live que caiu no ar: fica na barra, no recado em cima do programa e no Preparar
  // até a pessoa entrar de novo ou dispensar
  const [queda, setQueda] = useState<QuedaDaLive | null>(null);
  const [subida, setSubida] = useState<SituacaoDaSubida>('boa');
  const subidaInstavel = transmissao !== null && subida === 'instavel';
  const dispensarQueda = () => {
    setQueda(null);
    setFalhaAoEntrar(null);
  };
  const [pedidoAoVivo, setPedidoAoVivo] = useState<{ avisos: string[]; resolver: (canais: Destination[] | null) => void } | null>(null);
  // Um webinar excluído com o estúdio aberto: a live segue, sem plano para comparar
  const avisouRemocao = useRef(false);
  useEffect(() => {
    if (!webinar?.removido || avisouRemocao.current) return;
    avisouRemocao.current = true;
    toast.info('O webinar foi excluído', 'O estúdio continua aberto. A confirmação de entrar ao vivo não tem mais canais planejados para comparar.');
  }, [webinar?.removido, toast]);

  const entrarAoVivo = async () => {
    if (faseDoAr !== 'parada' || impedimento || !compositor.stream) return;
    // O que o público vai receber de errado, dito antes e não depois: entrar mudo
    // ou sem câmera é o erro mais comum de uma primeira live
    const avisos = [
      !leitura.microfone ? 'Sem microfone: o público não vai ouvir você.' : mudo ? 'O microfone está mudo.' : null,
      !leitura.camera ? 'Sem câmera: o programa mostra só o seu nome.' : null,
    ].filter((a): a is string => a !== null);
    // A confirmação mostra quem recebe e devolve exatamente essa lista: é ela
    // que vai à API, e não os canais prontos de depois do clique
    const confirmados = await new Promise<Destination[] | null>((resolver) => setPedidoAoVivo({ avisos, resolver }));
    setPedidoAoVivo(null);
    if (!confirmados || confirmados.length === 0 || faseDoAr !== 'parada') return;
    setFalhaAoEntrar(null);
    setSubida('boa');
    setFaseDoAr('entrando');
    let autorizada: Awaited<ReturnType<typeof pedirTransmissao>> | null = null;
    try {
      // O clique na confirmação é o gesto que libera o som
      const comSom = await compositor.prepararSom();
      autorizada = await pedirTransmissao(confirmados, webinar?.title, webinar?.id);
      if (!compositor.stream) throw new Error('O programa não está mais disponível.');
      const registrada = autorizada;
      const curso = await comecarTransmissao({
        stream: compositor.stream,
        comSom,
        motor: autorizada.motor,
        bilhete: autorizada.bilhete,
        destinos: autorizada.destinos,
        aoDestino: (id, estado, detalhe) => {
          const atual = transmissaoRef.current;
          if (atual?.id === registrada.id) {
            atual.canais = atual.canais.map((c) => (c.id === id ? mudarCanal(c, estado, detalhe, Date.now()) : c));
            if (estado === 'no-ar') atual.jaNoAr = true;
            setTransmissao({ ...atual });
          }
          const canal = registrada.destinos.find((d) => d.id === id);
          const outrosNoAr = (atual?.canais ?? []).filter((c) => c.id !== id && c.estado === 'no-ar').length;
          const osOutros = outrosNoAr > 0 ? ' Os outros canais seguem no ar.' : ' Nenhum canal está recebendo a live agora.';
          // Só para o leitor de tela: para os olhos, o recado da imagem e o
          // canal na barra já dizem, e ficam. Um aviso por cima repetia os dois
          if (estado === 'falhou') falar(`${canal?.nome ?? 'Um canal'} caiu e não voltou.${osOutros}`);
          else if (estado === 'reconectando') falar(`${canal?.nome ?? 'Um canal'} caiu. O servidor está religando.${osOutros}`);
        },
        aoSubida: setSubida,
        aoEncerrar: (motivo, duracaoDoMotor) => {
          const caiu = transmissaoRef.current;
          if (caiu?.id !== registrada.id) return;
          // O motor só diz a duração quando é ele que encerra; na conexão que cai, conta-se daqui.
          // Sem nenhum canal no ar, não houve tempo no ar para dizer
          const chegou = caiu.canais.some((c) => c.estado === 'no-ar');
          const duracaoS = chegou ? duracaoDoMotor || Math.floor((Date.now() - caiu.curso.inicioEm) / 1000) : 0;
          transmissaoRef.current = null;
          setTransmissao(null);
          setFaseDoAr('parada');
          setQueda({ em: Date.now(), motivo, duracaoS });
          falar(`A transmissão caiu. ${motivo} Os canais pararam de receber a live.`);
        },
      });
      if (!montadoRef.current) {
        // A pessoa saiu do estúdio enquanto o motor conectava: a transmissão nasceu órfã e morre aqui
        void curso.parar();
        return;
      }
      transmissaoRef.current = { id: registrada.id, curso, canais: registrada.destinos.map((d) => ({ id: d.id, nome: d.nome, estado: 'conectando', desde: Date.now() })), jaNoAr: false };
      setTransmissao(transmissaoRef.current);
      setFaseDoAr('no-ar');
      setQueda(null);
      if (!comSom) toast.info('Entrando no ar sem som', 'O navegador não liberou o áudio. O programa vai aos canais só com a imagem.');
    } catch (erro) {
      console.error('Não deu para entrar ao vivo:', erro);
      // A API já registrou a transmissão: o banco precisa saber que ela não aconteceu
      if (autorizada) void desistirDaTransmissao(autorizada.id, erro instanceof Error ? erro.message : 'A transmissão não começou.');
      if (montadoRef.current) {
        setFaseDoAr('parada');
        setFalhaAoEntrar(erro instanceof Error ? erro.message : 'A transmissão não começou.');
        toast.error('Não deu para entrar ao vivo', erro instanceof Error ? erro.message : 'Tente de novo.');
      }
    }
  };

  // O caminho de volta depois de uma queda: a mesma confirmação de sempre, com quem recebe
  const entrarDeNovo = () => {
    if (impedimento) toast.info('Ainda não dá para entrar ao vivo', impedimento, verPlanos && { label: 'Ver planos', onClick: verPlanos });
    else void entrarAoVivo();
  };

  const pararTransmissao = async () => {
    const atual = transmissaoRef.current;
    if (!atual) return;
    transmissaoRef.current = null;
    setFaseDoAr('encerrando');
    const n = atual.canais.filter((c) => c.estado === 'no-ar').length;
    const { confirmado } = await atual.curso.parar();
    setTransmissao(null);
    setFaseDoAr('parada');
    const tempo = formatarTempo(Math.floor((Date.now() - atual.curso.inicioEm) / 1000));
    if (!confirmado) toast.info('Transmissão encerrada', 'O servidor não confirmou o fim; os canais podem levar alguns segundos para parar.');
    else if (n === 0) toast.info('Transmissão encerrada', 'Nenhum canal chegou a receber a live.');
    else toast.success('Transmissão encerrada', `${tempo} no ar em ${n} ${n === 1 ? 'canal' : 'canais'}.`);
  };
  const encerrarTransmissao = async () => {
    if (faseDoAr !== 'no-ar') return;
    // Ninguém recebeu nada ainda: é desistir da conexão, sem pergunta
    if (!transmissaoRef.current?.jaNoAr) return pararTransmissao();
    const ok = await confirm({
      title: 'Encerrar a transmissão?',
      description: 'Os canais param de receber a live agora. O estúdio continua aberto.',
      confirmLabel: 'Encerrar transmissão',
      destructive: true,
    });
    if (ok) await pararTransmissao();
  };
  // As perguntas e os avisos abrem fora desta árvore: sem isto, no tema claro,
  // "Encerrar a transmissão?" acendia uma caixa branca no meio da mesa escura
  useEffect(() => {
    document.documentElement.dataset.surface = 'console';
    return () => {
      delete document.documentElement.dataset.surface;
    };
  }, []);
  useMaterialDoEstudio(compositor);
  // Só em desenvolvimento: `__pwQuadros()` no console dá os quadros atrasados, para medir.
  // Conta só o laço: o que a gravação perde depois do desenho se conta no arquivo
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const janela = window as unknown as { __pwQuadros?: () => ReturnType<CompositorDoPrograma['totaisDosQuadros']> };
    janela.__pwQuadros = () => compositor.totaisDosQuadros();
    return () => {
      delete janela.__pwQuadros;
    };
  }, [compositor]);
  // O carmim do ar nos monitores (`[data-air="on"]` no index.css) e a aba que pergunta antes de fechar
  useEffect(() => {
    document.body.dataset.air = aoVivo ? 'on' : 'off';
    return () => {
      delete document.body.dataset.air;
    };
  }, [aoVivo]);
  useEffect(() => {
    if (!transmissao) return;
    const avisar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault();
      evento.returnValue = '';
    };
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [transmissao]);
  const pararTransmissaoRef = useRef(pararTransmissao);
  pararTransmissaoRef.current = pararTransmissao;

  // O palco contado à sala: é por aqui que o convidado sabe se está no ar
  const convidadosNoPrograma = convidadosDoEstado(programa.activeParticipantIds).map((id) => id.slice(2));
  const palcoDosConvidados: PalcoDosConvidados = {
    noPalco: convidadosNoPalco,
    ...presencasDoPrograma(convidadosNoPrograma, mostraPessoas(programa.activeParticipantIds), silenciados),
    silenciados,
  };
  saidaDaSalaRef.current = { noPrograma: convidadosNoPrograma, direto, aoVivo };
  const chaveDoPalco = JSON.stringify([palcoDosConvidados, aoVivo, gravacao !== null]);
  useEffect(() => {
    malha.setPalco({ ...palcoDosConvidados, aoVivo, gravando: gravacao !== null });
    // A chave resume tudo o que o palco conta
  }, [malha, chaveDoPalco]);

  // Como estão os canais, numa frase: o recado de um canal com problema a traz inteira
  const fraseDosCanais = (canaisDaLive: CanalDaLive[]) => {
    const noAr = canaisDaLive.filter((c) => c.estado === 'no-ar').map((c) => c.nome);
    const outros = canaisDaLive.filter((c) => c.estado !== 'no-ar').map((c) => `${c.nome}: ${leituraDoCanal(c, agoraDaLive).palavra}`);
    return [noAr.length ? `No ar em ${juntar(noAr)}` : canaisQueDesistiram === canaisDaLive.length ? 'Nenhum canal no ar' : 'Conectando aos canais', ...outros].join(' · ');
  };

  // Sair do estúdio gravando ou transmitindo, por qualquer caminho (o botão, a
  // sessão que cai, outra rota), encerra antes de soltar as trilhas que os dois leem
  const pararEGuardarRef = useRef(pararEGuardar);
  pararEGuardarRef.current = pararEGuardar;
  useEffect(() => {
    compositor.iniciar();
    return () => {
      if (gravacaoRef.current) void pararEGuardarRef.current();
      if (transmissaoRef.current) void pararTransmissaoRef.current();
      compositor.soltar();
    };
  }, [compositor]);
  useEffect(() => compositor.setCamera(localStream), [compositor, localStream]);
  useEffect(() => compositor.setTela(screenStream), [compositor, screenStream]);
  // versaoDoAudio: a trilha trocada dentro do mesmo stream (ajustes de som)
  useEffect(() => {
    compositor.setMicrofone(localStream?.getAudioTracks()[0] ?? null);
  }, [compositor, localStream, versaoDoAudio]);
  // Os convidados da sala chegam ao vídeo e à mistura; quem saiu, sai de lá também
  const convidadosNoCompositor = useRef<Set<string>>(new Set());
  useEffect(() => {
    const atuais = new Set(pessoasDaSala.map((p) => `g-${p.id}`));
    for (const antigo of convidadosNoCompositor.current) if (!atuais.has(antigo)) compositor.setConvidado(antigo, null);
    for (const p of pessoasDaSala) compositor.setConvidado(`g-${p.id}`, p.camera);
    convidadosNoCompositor.current = atuais;
  }, [compositor, pessoasDaSala]);

  // A câmera ou o microfone que param no meio (aparelho desligado, outro
  // programa os tomou) param o programa: quem opera fica sabendo na hora.
  // O stop() das trocas de aparelho não dispara `ended`, então não avisa.
  useEffect(() => {
    if (!localStream) return;
    const tirar = localStream.getTracks().map((trilha) => {
      const aoAcabar = () => {
        // O aviso some em segundos; o ladrilho e o Preparar ficam dizendo até o aparelho voltar.
        // A trilha parada continua no mesmo stream: a versão é o que faz o estúdio reler
        setFalhas((f) => (trilha.kind === 'video' ? { ...f, camera: 'parou' } : { ...f, microfone: 'parou' }));
        setVersaoDoAudio((n) => n + 1);
        toast.error(
          trilha.kind === 'video' ? 'A câmera parou' : 'O microfone parou',
          'O aparelho foi desligado ou outro programa o tomou. Escolha outro no menu ao lado do botão, ou ligue-o de novo.',
        );
      };
      trilha.addEventListener('ended', aoAcabar);
      return () => trilha.removeEventListener('ended', aoAcabar);
    });
    return () => tirar.forEach((f) => f());
  }, [localStream, versaoDoAudio, toast]);

  const sairDoEstudio = async () => {
    if (faseDoAr === 'entrando') {
      toast.info('A transmissão está começando', 'Espere ela entrar no ar para encerrar e sair.');
      return;
    }
    if (transmissaoRef.current) {
      const ok = await confirm({
        title: 'Encerrar a transmissão e sair?',
        description: 'Os canais param de receber a live agora.',
        confirmLabel: 'Encerrar e sair',
        destructive: true,
      });
      if (!ok) return;
      await pararTransmissao();
    } else if (gravacaoRef.current) {
      const ok = await confirm({
        title: 'Parar a gravação e sair?',
        description: 'A gravação para agora e o arquivo baixa neste computador.',
        confirmLabel: 'Parar e sair',
      });
      if (!ok) return;
    }
    if (gravacaoRef.current) void pararEGuardar();
    onSair();
  };
  // Sem lista de dependências: a guarda lê a live e a gravação deste render
  useEffect(() => {
    guardaDaSaida.current = {
      precisa: () => faseDoAr === 'entrando' || !!transmissaoRef.current || !!gravacaoRef.current,
      sair: sairDoEstudio,
    };
    return () => {
      guardaDaSaida.current = null;
    };
  });
  // ── As colunas: as pessoas, o palco e a ferramenta ────────────────────────
  const largo = useConsulta(TELA_LARGA);
  const monitorGrande = useConsulta(MONITOR_GRANDE);
  const janelaBaixa = useConsulta(COMPACTO);
  const foraDoCelular = useConsulta(FORA_DO_CELULAR);
  // Numa coluna só, a imagem de uma janela baixa e o preview da mesa de corte empurram os
  // aparelhos para fora da tela: presos no pé, silenciar segue a um toque
  const aparelhosNoPe = !largo && (janelaBaixa || !monitorUnico);
  useFocoSeguro('estudio-principal');
  const [colunas, setColunas] = usePreferencia<Colunas>('pw_colunas_do_estudio', COLUNAS_INICIAIS, (c) => ({
    painel: entre(c.painel, COLUNAS.painel),
    painelRecolhido: c.painelRecolhido === true,
    pessoas: c.pessoas !== false,
  }));
  // No notebook só cabe um lado aberto: abrir as pessoas guarda a ferramenta, e
  // fechá-las a traz de volta. O estado é da visita; o do monitor grande, da pessoa
  const [pessoasNoNotebook, setPessoasNoNotebook] = useState(false);
  const pessoasAbertas = monitorGrande ? colunas.pessoas : pessoasNoNotebook;
  const painelRecolhido = colunas.painelRecolhido || (!monitorGrande && pessoasNoNotebook);
  const mostrarPessoas = (abertas: boolean) => {
    if (monitorGrande) setColunas((c) => ({ ...c, pessoas: abertas }));
    setPessoasNoNotebook(!monitorGrande && abertas);
  };
  const larguraAutomatica = monitorGrande ? LARGURA_AUTOMATICA.monitor : LARGURA_AUTOMATICA.notebook;
  const larguraDoPainel = colunas.painel === COLUNAS.painel.padrao ? larguraAutomatica : colunas.painel;
  // Guardado, o padrão quer dizer "automática"; quem escolhe exatamente essa largura
  // fica 1px ao lado, senão a coluna pulava de volta e as setas do divisor emperravam
  const mudarOPainel = (largura: number) => {
    const { padrao } = COLUNAS.painel;
    setColunas((c) => ({ ...c, painel: largura === larguraAutomatica ? padrao : largura === padrao ? padrao - 1 : largura }));
  };
  const larguraDasColunas = {
    '--col-pessoas': pessoasAbertas ? '15.5rem' : '4.5rem',
    '--col-painel': painelRecolhido ? '5rem' : `min(${larguraDoPainel}px, ${COLUNAS.painel.tetoNaJanela * 100}vw)`,
  } as CSSProperties;
  const areaDoEstudioRef = useRef<HTMLElement>(null);
  // Quem entrou pelo teclado continua no estúdio: o botão que abriu sumiu com o painel,
  // e o foco caía no <body>, com o primeiro Tab de volta no logo
  useEffect(() => {
    if (!document.activeElement || document.activeElement === document.body) {
      document.getElementById('estudio-titulo')?.focus({ preventScroll: true });
    }
  }, []);
  const previewRef = useRef<HTMLElement>(null);
  const botaoVerPreviewRef = useRef<HTMLButtonElement>(null);
  const botaoVoltarRef = useRef<HTMLButtonElement>(null);
  const [posicaoDosAjustes, setPosicaoDosAjustes] = useState<number | null>(null);

  // Abrir uma ferramenta, pelo trilho ou por fora dele (um aparelho, um recado)
  const abrirFerramenta = (proxima: Ferramenta) => {
    setFerramenta(proxima);
    setPosicaoDosAjustes(null);
    setPessoasNoNotebook(false);
    setColunas((c) => (c.painelRecolhido ? { ...c, painelRecolhido: false } : c));
  };
  // As pessoas moram na coluna da esquerda; só no celular elas são uma ferramenta
  const ferramentaAberta: Ferramenta = largo && ferramenta === 'convidados' ? 'preparar' : ferramenta;
  const [focarPessoa, setFocarPessoa] = useState<string | null>(null);
  const verPessoa = (id: string) => {
    if (largo) {
      mostrarPessoas(true);
      setFocarPessoa(id);
      return;
    }
    abrirFerramenta('convidados');
    requestAnimationFrame(() => document.getElementById(`pessoa-${id}`)?.focus());
  };
  // Trocar o link pergunta sempre: derruba a malha e, com a sala vazia, mata os convites já enviados
  const trocandoAgoraRef = useRef(false);
  const pedirLinkNovo = async () => {
    if (trocandoAgoraRef.current) return;
    const naSala = pessoasDaSala.length;
    const noPalco = convidadosNoPalco.length;
    const ok = await confirm({
      title: 'Gerar um link novo?',
      description: [
        naSala === 0 ? '' : naSala === 1 ? 'A pessoa na sala sai da chamada agora.' : `As ${naSala} pessoas na sala saem da chamada agora.`,
        noPalco === 0 ? '' : noPalco === 1 ? 'Quem está no palco sai do programa.' : `Os ${noPalco} no palco saem do programa.`,
        naSala === 0 ? 'O link que você já enviou deixa de valer, e só quem receber o novo consegue entrar.' : 'O link antigo deixa de valer, e só quem receber o novo volta a entrar.',
      ]
        .filter(Boolean)
        .join(' '),
      confirmLabel: 'Gerar link novo',
      destructive: true,
    });
    if (!ok) return;
    trocandoAgoraRef.current = true;
    const token = novoTokenDeSala();
    tokenPedidoAquiRef.current = token;
    try {
      // Só troca depois de a conta guardar: sem isso o antigo seguiria valendo nos outros computadores
      await onTokenDaSala(token);
      toast.success('Link novo criado', 'O antigo não vale mais. Copie o novo em Convidar.');
    } catch {
      toast.error('O link não mudou', 'Não deu para salvar o link novo na sua conta, e o de antes continua valendo. Confira a conexão e tente de novo.');
    } finally {
      trocandoAgoraRef.current = false;
    }
  };

  // Tirar alguém da sala não bloqueia: o link é o mesmo até quem opera trocar
  const tirarDaSala = async (id: string) => {
    const pessoa = pessoasDaSala.find((p) => p.id === id);
    if (!pessoa) return;
    const ok = await confirm({
      title: `Tirar ${pessoa.nome} da sala?`,
      description: [
        'A chamada com essa pessoa termina agora.',
        convidadosNoPrograma.includes(id) ? 'Ela sai do programa.' : '',
        'Com o mesmo link ela pode voltar; para impedir, gere um link novo.',
      ]
        .filter(Boolean)
        .join(' '),
      confirmLabel: 'Tirar da sala',
      destructive: true,
    });
    if (!ok) return;
    tiradosRef.current.add(id);
    malha.tirar(id);
  };

  const rolarAoPreview = () => {
    const area = areaDoEstudioRef.current;
    const preview = previewRef.current;
    if (!area || !preview) return;
    area.scrollTo({
      top: area.scrollTop + preview.getBoundingClientRect().top - area.getBoundingClientRect().top - 8,
      behavior: 'instant',
    });
    botaoVoltarRef.current?.focus({ preventScroll: true });
  };

  const verPreview = () => {
    const area = areaDoEstudioRef.current;
    if (!area || !previewRef.current) return;
    // Num segundo toque a posição guardada é a dos ajustes, não a do preview
    if (posicaoDosAjustes !== null) return rolarAoPreview();
    setPosicaoDosAjustes(area.scrollTop);
  };

  const voltarAosAjustes = () => {
    const area = areaDoEstudioRef.current;
    if (!area || posicaoDosAjustes === null) return;
    area.scrollTo({ top: posicaoDosAjustes, behavior: 'instant' });
    setPosicaoDosAjustes(null);
    requestAnimationFrame(() => botaoVerPreviewRef.current?.focus({ preventScroll: true }));
  };

  useLayoutEffect(() => {
    if (posicaoDosAjustes === null) return;
    const quadro = requestAnimationFrame(rolarAoPreview);
    return () => cancelAnimationFrame(quadro);
  }, [posicaoDosAjustes]);

  const ligados = canais.filter((d) => d.selected);

  // ── Repor como estava ─────────────────────────────────────────────────────
  // Recarregar perdia a cena e os gráficos que estavam ligados. O estúdio abre
  // limpo do mesmo jeito, e oferece o que o programa tinha
  const [paraRepor, setParaRepor] = useState<UltimoEstudio | null>(() => lerUltimo(usuario.uid, webinar?.id ?? null));
  const guardouRef = useRef(false);
  const webinarId = webinar?.id ?? null;
  useEffect(() => {
    const retrato = retratoDoPrograma(programa, relogio, webinarId, Date.now());
    // Limpo desde que abriu, não apaga o que ainda está sendo oferecido
    if (!retrato && !guardouRef.current) return;
    guardarUltimo(usuario.uid, retrato);
    guardouRef.current = retrato !== null;
  }, [programa, relogio, webinarId, usuario.uid]);
  const cenaParaRepor = paraRepor ? cenaPeloId(paraRepor.cenaId) : undefined;
  const reporPedeATela = !!cenaParaRepor && precisaDaTela(cenaParaRepor) && !temTela && !!navigator.mediaDevices?.getDisplayMedia;
  const fecharRepor = () => {
    setParaRepor(null);
    // O botão some com o aviso: o foco fica no estúdio, e não no <body>
    areaDoEstudioRef.current?.focus({ preventScroll: true });
  };
  const repor = () => {
    if (!paraRepor) return;
    const { bannerId, tickerId, cronometro, oferta } = paraRepor;
    if (cenaParaRepor && precisaDaTela(cenaParaRepor) && !temTela) cenaAEsperaDaTelaRef.current = cenaParaRepor.id;
    else if (cenaParaRepor && cenaParaRepor.id !== CENA_INICIAL.id) escolherCena(cenaParaRepor);
    setEscolha((e) => ({
      ...e,
      bannerId: bannerId ?? e.bannerId,
      tickerId: tickerId ?? e.tickerId,
      cronometro: cronometro ? { titulo: cronometro.titulo, noPreview: true } : e.cronometro,
    }));
    if (cronometro) setRelogio(cronometro.relogio);
    if (oferta) setQr((q) => ({ ...q, noPreview: true }));
    fecharRepor();
    // No mesmo clique: o navegador só abre o seletor de tela dentro do gesto
    if (reporPedeATela) void alternarTela();
  };
  const dispensarRepor = () => {
    guardarUltimo(usuario.uid, null);
    fecharRepor();
  };

  // ── Os nomes no programa ──────────────────────────────────────────────────
  const [nomes, setNomes] = usePreferencia('pw_nomes_no_programa', { ligados: true }, (n) => ({ ligados: n.ligados !== false }));

  // ── Os atalhos do teclado ─────────────────────────────────────────────────
  const [atalhos, setAtalhos] = usePreferencia('pw_atalhos_do_estudio', { letras: true }, (a) => ({ letras: a.letras !== false }));
  const aoTeclarRef = useRef<(e: KeyboardEvent) => void>(() => {});
  aoTeclarRef.current = (e) => {
    const acao = acaoDaTecla(e, { letras: atalhos.letras, cenas: CENAS.length });
    if (!acao || e.defaultPrevented || tecladoOcupado(e.target)) return;
    e.preventDefault();
    if (acao.tipo === 'cena') {
      const escolhida = CENAS[acao.indice];
      escolherCenaDaMesa(escolhida);
      if (!precisaDaTela(escolhida) || temTela) falar(`Cena ${escolhida.nome}`);
    } else if (acao.tipo === 'microfone') {
      if (!leitura.microfone) return abrirFerramenta('preparar');
      alternarMicrofone();
      falar(mudo ? 'Microfone ligado' : 'Microfone mudo');
    } else {
      if (!leitura.camera) return abrirFerramenta('preparar');
      alternarCamera();
      falar(cameraDesligada ? 'Câmera ligada' : 'Câmera desligada');
    }
  };
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => aoTeclarRef.current(e);
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, []);

  // ── O que falta, e o que há a dizer agora ─────────────────────────────────
  const situacao: SituacaoDoEstudio = {
    camera: leitura.camera,
    cameraDesligada,
    onLigarCamera: alternarCamera,
    microfone: leitura.microfone,
    mudo,
    onLigarMicrofone: alternarMicrofone,
    falhaDaCamera: falhas.camera,
    falhaDoMicrofone: falhas.microfone,
    onTentarDeNovo: () => void tentarAparelhosDeNovo(),
    tentando: tentandoAparelhos,
    esperando: esperandoAparelhos,
    canaisLigados: ligados.length,
    canaisProntos: canaisProntos.length,
    servidorFora: transmissaoDisponivel === false,
    onVerPlanos: verPlanos,
    falhaAoEntrar,
    queda: queda ? fraseDaQueda(queda, falhaAoEntrar) : null,
    onEntrarDeNovo: foraDoCelular ? entrarDeNovo : undefined,
    canaisComProblema: transmissao ? canaisComProblema : 0,
    subidaInstavel,
    noAr: faseDoAr !== 'parada',
    onCanais,
  };
  const pendencias = pendenciasDoEstudio(situacao);

  // O botão some com o recado: o foco fica no estúdio, e não no <body>
  const dispensar = (agir: () => void) => () => {
    agir();
    areaDoEstudioRef.current?.focus({ preventScroll: true });
  };
  const verOQueFalta = { rotulo: 'Ver', onClick: () => abrirFerramenta('preparar') };
  const esperandoNoBastidor = pessoasDaSala.filter((p) => chegadas.includes(p.id) && !convidadosNoPalco.includes(p.id));
  // Um recado de cada vez, do mais urgente ao menos: o que derruba a live vem antes do que pode esperar
  const recado = ((): Recado | null => {
    if (queda && faseDoAr === 'parada') {
      return {
        id: 'queda',
        sinal: '✕',
        tom: 'erro',
        curta: 'Os canais não recebem mais a live',
        frase: fraseDaQueda(queda, falhaAoEntrar),
        acoes: [verOQueFalta, { rotulo: 'Dispensar', onClick: dispensar(dispensarQueda), discreta: true }],
      };
    }
    if (subidaInstavel) {
      return {
        id: 'subida',
        sinal: '▲',
        tom: 'aviso',
        curta: 'Conexão instável',
        frase: 'Conexão instável: a live pode cair. A internet não está dando conta de enviar o vídeo.',
        acoes: [verOQueFalta],
      };
    }
    // Um canal que não volta fica com problema até o fim da live: quem acabou de chegar
    // passa na frente dele, que segue marcado na barra e no Preparar
    if (transmissao && canaisComProblema > 0 && (canaisQueDesistiram === transmissao.canais.length || esperandoNoBastidor.length === 0)) {
      const comProblema = transmissao.canais.filter((c) => ['atencao', 'falha'].includes(leituraDoCanal(c, agoraDaLive).tom));
      const todosCairam = canaisQueDesistiram === transmissao.canais.length;
      return {
        id: 'canais',
        sinal: todosCairam ? '✕' : '▲',
        tom: todosCairam ? 'erro' : 'aviso',
        curta: comProblema.length === 1 ? `${comProblema[0].nome}: ${leituraDoCanal(comProblema[0], agoraDaLive).palavra}` : `${comProblema.length} canais com problema`,
        frase: fraseDosCanais(transmissao.canais),
        acoes: [{ rotulo: 'Ver canais', onClick: abrirCanais }],
      };
    }
    if (falhaAoEntrar && faseDoAr === 'parada') {
      return {
        id: 'entrada',
        sinal: '▲',
        tom: 'aviso',
        curta: 'Não deu para entrar ao vivo',
        frase: `A última tentativa não entrou no ar. ${falhaAoEntrar}`,
        acoes: [verOQueFalta, { rotulo: 'Dispensar', onClick: dispensar(() => setFalhaAoEntrar(null)), discreta: true }],
      };
    }
    if (esperandoNoBastidor.length > 0) {
      const [primeira] = esperandoNoBastidor;
      return {
        id: 'chegada',
        sinal: '▲',
        tom: 'aviso',
        frase: esperandoNoBastidor.length === 1 ? `${primeira.nome} chegou e espera no bastidor` : `${esperandoNoBastidor.length} pessoas chegaram e esperam no bastidor`,
        acoes: [{ rotulo: 'Ver', onClick: () => verPessoa(primeira.id) }],
      };
    }
    if (paraRepor) {
      return {
        id: 'repor',
        sinal: '↺',
        tom: 'neutro',
        frase: fraseDoUltimo(paraRepor, temTela),
        acoes: [
          { rotulo: reporPedeATela ? 'Repor e compartilhar a tela' : 'Repor', onClick: repor },
          { rotulo: 'Dispensar', onClick: dispensarRepor, discreta: true },
        ],
      };
    }
    return null;
  })();

  // O botão principal da barra: sempre o próximo passo, com o nome dele
  const proximoPasso = ((): ProximoPasso => {
    const ar = <Radio size={16} aria-hidden="true" />;
    const motivo = impedimento ?? undefined;
    if (transmissaoDisponivel === false) {
      return {
        rotulo: 'Entrar ao vivo',
        icone: ar,
        motivo,
        primario: false,
        entrada: false,
        onClick: () => toast.info('Ainda não dá para entrar ao vivo', impedimento ?? undefined),
      };
    }
    if (verPlanos) return { rotulo: 'Ver planos', icone: null, motivo, primario: true, entrada: false, onClick: verPlanos };
    if (canaisProntos.length === 0) {
      const rotulo = ligados.length === 0 ? 'Ligar um canal' : ligados.length === 1 ? 'Completar o canal' : 'Completar os canais';
      return { rotulo, icone: <Plus size={16} aria-hidden="true" />, motivo, primario: true, entrada: false, onClick: onCanais };
    }
    return { rotulo: queda ? 'Entrar de novo' : 'Entrar ao vivo', icone: ar, primario: true, entrada: true, onClick: () => void entrarAoVivo() };
  })();

  const pessoas: PessoasProps = {
    localStream,
    nome,
    cameraDesligada: cameraDesligada || !leitura.camera,
    mudo: mudo || !leitura.microfone,
    aoVivo,
    link: linkDaSala,
    onNovoLink: () => void pedirLinkNovo(),
    conectada: salaConectada,
    pessoas: pessoasDaSala,
    palco: palcoDosConvidados,
    saidas: saidasDaSala,
    chegadas: esperandoNoBastidor.map((p) => p.id),
    onVistas: () => setChegadas([]),
    limiteDePessoas,
    onPalco: porNoPalco,
    onSilenciar: silenciar,
    onTirar: (id) => void tirarDaSala(id),
    onTentarDeNovo: (id) => malha.tentarDeNovo(id),
    nomesNoPrograma: nomes.ligados,
    onNomesNoPrograma: (nomesLigados) => setNomes({ ligados: nomesLigados }),
  };

  const painel = (() => {
    switch (ferramentaAberta) {
      case 'preparar':
        return (
          <PainelPreparo
            situacao={situacao}
            pendencias={pendencias}
            compartilhando={!!screenStream}
            podeCompartilhar={!!navigator.mediaDevices?.getDisplayMedia}
            onCompartilhar={() => void alternarTela()}
            onRevisarCanais={abrirCanais}
            onAbrir={abrirFerramenta}
          />
        );
      case 'ajuda':
        return (
          <PainelDeAjuda
            mesaDeCorte={monitores.sempreDois}
            onMesaDeCorte={(ligada) => setMonitores({ sempreDois: ligada })}
            letrasLigadas={atalhos.letras}
            onLetras={(letras) => setAtalhos({ letras })}
          />
        );
      case 'camera':
        return (
          <PainelCamera
            ajustes={ajustes}
            onAjustes={setAjustes}
            captura={captura}
            onCaptura={(proxima) => void mudarCaptura(proxima)}
            camera={leitura.camera}
            aplicando={aplicandoCaptura}
          />
        );
      case 'quadro':
        return (
          <PainelDoQuadro
            ajustes={ajustes}
            onAjustes={setAjustes}
            card={cardDaCamera}
            onCard={setCardDaCamera}
            cenaTemCard={layoutUsaCard(cena.layout)}
            guias={mostrarGuias}
            onGuias={setMostrarGuias}
          />
        );
      case 'audio':
        return (
          <PainelAudio
            captura={captura}
            onCaptura={(proxima) => void mudarCaptura(proxima)}
            microfone={leitura.microfone}
            aplicando={aplicandoCaptura}
          />
        );
      case 'convidados':
        return <PainelDePessoas {...pessoas} />;
      case 'slides':
        return (
          <SecaoDaApresentacao
            apresentacao={apresentacao}
            noPreview={!!apresentacaoNoPreview && apresentacaoNoPreview.id === apresentacao.aberta?.id}
            noPrograma={!!programa.apresentacao && programa.apresentacao.id === apresentacao.aberta?.id}
            onPreview={porApresentacao}
          />
        );
      case 'clipes':
        return (
          <PainelMidia
            clipeNoPreview={clipeNoPreview}
            pedido={clipePedido}
            onPedir={setClipePedido}
            clipeNoPrograma={programa.clipe?.id ?? null}
            situacaoNoPrograma={player ? situacaoDoClipe(player, programa) : null}
            telaNoPrograma={desenhaATela(programa)}
            // Tocar de novo o clipe do programa é da fonte, como iniciar o cronômetro: vale na hora.
            // Numa cena sem tela, só volta ao começo: tocar ali seria som sem imagem, e o clipe
            // toca quando a tela voltar
            onTocarNoPrograma={() => {
              if (!player) return;
              if (player.video.ended) player.video.currentTime = 0;
              if (desenhaATela(programa)) tocar(player);
            }}
            onClipe={porClipe}
          />
        );
      case 'roteiro':
        return (
          <PainelRoteiro
            roteiro={roteiro}
            deQue={webinar ? `do webinar ${webinar.title}` : 'geral'}
            teleprompter={teleprompter}
            onTeleprompter={setTeleprompter}
            progresso={progresso}
            onAbrirJanela={() => void abrirJanela()}
            onFecharJanela={fecharJanela}
          />
        );
      case 'graficos':
        return (
          <PainelGraficos
            escolha={escolha}
            onEscolha={setEscolha}
            banners={banners}
            tickers={tickers}
            programa={programa}
            relogio={relogio}
            onRelogio={setRelogio}
          />
        );
      case 'qr':
        return <PainelQrCode qr={qr} onQr={setQr} noPrograma={!!programa.graficos.qr} />;
      case 'marca':
        return <PainelDaMarca escolha={escolha} onEscolha={setEscolha} programa={programa} cor={cor} onCor={onCor} />;
      case 'chat':
        return (
          <div className="flex h-[30rem] flex-col lg:h-0 lg:min-h-80 lg:flex-1">
            <VirtualizedChat
              comments={comentarios}
              pinnedComment={comentarioFixado}
              onPinComment={(id) => setComentarioFixado(id ? comentarios.find((c) => c.id === id) ?? null : null)}
              onPostComment={onComentar}
              onClearComments={() => {
                onLimparChat();
                setComentarioFixado(null);
              }}
            />
          </div>
        );
    }
  })();

  // Os aparelhos: na barra do palco no computador; abaixo de lg, presos no alto da ferramenta
  const aparelhos = (
    <AparelhosDoEstudio
      stream={localStream}
      mudo={mudo}
      onAlternarMicrofone={alternarMicrofone}
      cameraDesligada={cameraDesligada}
      onAlternarCamera={alternarCamera}
      compartilhando={!!screenStream}
      onAlternarTela={() => void alternarTela()}
      onEscolherDispositivo={(tipo, deviceId) => void escolherAparelho(tipo, deviceId)}
      versaoDoAudio={versaoDoAudio}
      gravando={gravacao !== null}
      inicioDaGravacao={gravacao?.inicioEm ?? null}
      gravandoSemSom={gravacao !== null && !gravacao.comSom}
      onAlternarGravacao={() => void alternarGravacao()}
      onOferta={() => abrirFerramenta('qr')}
      ofertaNoPrograma={!!programa.graficos.qr}
      microfoneIndisponivel={!leitura.microfone}
      cameraIndisponivel={!leitura.camera}
      onAparelhoIndisponivel={() => abrirFerramenta('preparar')}
      esperandoAparelhos={esperandoAparelhos}
      letrasLigadas={atalhos.letras}
    />
  );

  // Só o preview segue em HTML (interativo: o card se arrasta); o programa é o compositor
  const monitor = (estado: StudioSceneState, extra: Partial<Parameters<typeof StudioPreview>[0]> = {}) => (
    <StudioPreview
      estado={estado}
      participantes={participantes}
      localStream={localStream}
      screenStream={screenStream}
      cameraDesligada={cameraDesligada}
      camera={ajustes}
      relogio={relogio}
      nomes={nomes.ligados}
      mostrarGuias={mostrarGuias}
      playerDoClipe={player}
      paginaDaApresentacao={apresentacao.mostrada}
      {...extra}
    />
  );

  // O que o próximo quadro do vídeo desenha; roda a cada render do estúdio
  useEffect(() => {
    compositor.atualizar({
      programa,
      saindo: programaQueSai,
      nome,
      cameraDesligada,
      camera: ajustes,
      relogio,
      playerDoClipe: player,
      paginaDaApresentacao: apresentacao.mostrada,
      convidados: pessoasDaSala.map((p) => ({ id: `g-${p.id}`, nome: p.nome, semVideo: p.semVideo })),
      silenciados: silenciados.map((id) => `g-${id}`),
      nomes: nomes.ligados,
    });
  });

  return (
    // Os painéis leem o modo para falar a língua certa ("Pôr no programa" × "Pôr no preview")
    <ModoDireto.Provider value={direto}>
      {/* O retorno da conversa: quem opera ouve os convidados com QUALQUER
          ferramenta aberta — o som não pode morar numa aba */}
      {pessoasDaSala.map((p) => (
        <SomDe key={p.id} stream={p.camera} />
      ))}
      <BarraDoEstudio
        sessao={webinar?.title}
        nomesDosCanais={transmissao ? transmissao.canais.filter((c) => c.estado !== 'parado').map((c) => c.nome) : canaisProntos.map((c) => c.name || nomeDaPlataforma(c.platform))}
        canaisLigados={ligados.length}
        canaisProntos={canaisProntos.length}
        onCanais={abrirCanais}
        transmissao={
          faseDoAr === 'no-ar' && transmissao
            ? {
                fase: 'no-ar',
                inicioEm: transmissao.curso.inicioEm,
                jaNoAr: transmissao.jaNoAr,
                canaisNoAr,
                canaisQueDesistiram,
                canaisComProblema,
                canaisTotal: transmissao.canais.length,
                subidaInstavel,
              }
            : { fase: faseDoAr === 'no-ar' ? 'entrando' : faseDoAr }
        }
        proximoPasso={proximoPasso}
        queda={queda ? tituloDaQueda(queda) : null}
        onEncerrar={() => void encerrarTransmissao()}
        onSair={() => void sairDoEstudio()}
        onVoltarAosAjustes={voltarAosAjustes}
        mostrarVoltaAosAjustes={posicaoDosAjustes !== null}
        botaoVoltarRef={botaoVoltarRef}
        resolucao={resolucao.saida}
        onResolucao={mudarResolucao}
        mesaDeCorte={monitores.sempreDois}
        onMesaDeCorte={(ligada) => setMonitores({ sempreDois: ligada })}
      />

      {/* O console (estúdio v5) em três colunas: as pessoas à esquerda, o palco
          com uma barra só no meio e as ferramentas à direita. Os lados abrem e
          fecham; a imagem fica com o que sobra, e a barra não sai do lugar.
          Abaixo de lg vira uma coluna que rola, e a ferramenta cresce com ela:
          numa caixa de altura fixa, metade dela ficava numa rolagem dentro da
          rolagem. */}
      {recado && !largo && <RecadoNaFaixa recado={recado} />}
      <main
        ref={areaDoEstudioRef}
        id="estudio-principal"
        tabIndex={-1}
        aria-label="Estúdio"
        style={larguraDasColunas}
        className={`grid min-h-0 flex-1 grid-cols-1 overflow-y-auto max-lg:content-start lg:grid-cols-[var(--col-pessoas)_minmax(0,1fr)_var(--col-painel)] lg:grid-rows-[minmax(0,1fr)] lg:gap-2 lg:overflow-hidden lg:px-2 lg:pb-2 ${aparelhosNoPe ? 'pb-22' : ''}`}
      >
        {largo && (
          <ColunaDePessoas
            {...pessoas}
            aberta={pessoasAbertas}
            onAlternar={() => mostrarPessoas(!pessoasAbertas)}
            focarEm={focarPessoa}
            onFocou={() => setFocarPessoa(null)}
          />
        )}

        <div className="min-w-0 lg:min-h-0">
          {/* Montada sempre, em qualquer largura: uma região que nasce com o texto dentro pode não ser anunciada */}
          <p role="status" className="sr-only">
            <span key={fala.n}>{fala.texto}</span>
          </p>
          <MesaDeMonitores
            cenaDoPrograma={cenaPeloId(programa.sceneId)?.nome ?? ''}
            programaAoVivo={aoVivo}
            cenaDoPreview={cena.nome}
            programa={<PalcoDoPrograma compositor={compositor} mostrarGuias={mostrarGuias} />}
            preview={monitor(estadoDoPreview, {
              onCardDaCamera: setCardDaCamera,
              onPorACamera: () => escolherCena(CENA_INICIAL),
            })}
            proximoCorte={
              // Só a mesa de corte tem próximo corte: no modo direto não há espera
              direto ? null : (
                <ProximoCorte
                  mudancas={mudancas}
                  bloqueio={bloqueio}
                  onJuntar={() => setMonitores({ sempreDois: false })}
                  transicao={<BotoesDeTransicao temMudanca={temMudanca} cortando={programaQueSai !== null} bloqueio={bloqueio} onCortar={cortar} />}
                />
              )
            }
            recado={largo ? recado : null}
            guias={<BotaoDasGuias ligadas={mostrarGuias} onAlternar={() => setMostrarGuias((v) => !v)} />}
            barra={
              <BarraDoPalco
                cenas={
                  <CenasDoPalco
                    cenas={CENAS}
                    comConvidados={convidadosNoPalco.length > 0}
                    idDoPrograma={programa.sceneId || CENA_INICIAL.id}
                    idDoPreview={cena.id}
                    temTela={temTela}
                    onEscolher={escolherCenaDaMesa}
                  />
                }
                aparelhos={largo ? aparelhos : undefined}
              />
            }
            unico={monitorUnico}
            refDoPreview={previewRef}
          />
        </div>

        <aside aria-label="Ferramentas" className="relative min-w-0 max-lg:mt-3 lg:min-h-0">
          <div className="lg:h-full lg:overflow-hidden lg:rounded-3xl lg:border lg:border-[var(--line)] lg:bg-[var(--surface)]">
            <PainelDoEstudio
              ativa={ferramentaAberta}
              onEscolher={abrirFerramenta}
              largo={largo}
              recolhido={painelRecolhido}
              onRecolher={() => setColunas((c) => ({ ...c, painelRecolhido: true }))}
              onVerPrograma={verPreview}
              rotuloVerPrograma={monitorUnico ? 'Ver o programa' : 'Ver o preview'}
              botaoVerProgramaRef={botaoVerPreviewRef}
              aparelhos={largo ? undefined : aparelhos}
              faltaAlgo={pendencias.length > 0}
              pessoasNaSala={pessoasDaSala.length}
              alguemEspera={esperandoNoBastidor.length > 0}
              aparelhosNoPe={aparelhosNoPe}
            >
              {painel}
            </PainelDoEstudio>
          </div>
          {!painelRecolhido && (
            <DivisorDeColuna
              rotulo="Largura do painel de ferramentas"
              lado="esquerda"
              largura={larguraDoPainel}
              {...COLUNAS.painel}
              padrao={larguraAutomatica}
              onLargura={mudarOPainel}
              className="my-4 hidden lg:block"
            />
          )}
        </aside>
      </main>

      {janelaAberta && (
        <JanelaDoTeleprompter aberta={janelaAberta} onFechada={janelaFechada}>
          <div className="flex h-full flex-col bg-[var(--bg)]">
            <ControlesDaJanela
              estado={teleprompter}
              onTocar={(tocando) => setTeleprompter((t) => ({ ...t, tocando }))}
              onVelocidade={(velocidade) => setTeleprompter((t) => ({ ...t, velocidade }))}
              onFechar={fecharJanela}
            />
            <LeitorDoRoteiro
              texto={roteiro.texto}
              estado={teleprompter}
              tamanhoPx={TAMANHO_NA_JANELA[teleprompter.tamanho]}
              progresso={progresso}
              espelhar={teleprompter.espelhar}
              onTocar={(tocando) => setTeleprompter((t) => ({ ...t, tocando }))}
              onVelocidade={(velocidade) => setTeleprompter((t) => ({ ...t, velocidade }))}
              className="min-h-0 flex-1"
            />
          </div>
        </JanelaDoTeleprompter>
      )}
      <ConfirmarAoVivo
        aberto={pedidoAoVivo !== null}
        canais={canais}
        planejadas={webinar?.removido ? undefined : webinar?.channels}
        avisos={pedidoAoVivo?.avisos ?? []}
        direto={direto}
        onConfirmar={(lista) => pedidoAoVivo?.resolver(lista)}
        onCancelar={() => pedidoAoVivo?.resolver(null)}
        onRevisarCanais={() => {
          pedidoAoVivo?.resolver(null);
          onCanais();
        }}
      />
      <ConfirmarAoVivo
        revisao
        aberto={revendoCanais && !transmissao && pedidoAoVivo === null}
        canais={canais}
        planejadas={webinar?.removido ? undefined : webinar?.channels}
        avisos={[]}
        direto={direto}
        onConfirmar={() => setRevendoCanais(false)}
        onCancelar={() => setRevendoCanais(false)}
        onRevisarCanais={() => {
          setRevendoCanais(false);
          onCanais();
        }}
      />
      <CanaisDaLive
        aberto={canaisDaLiveAbertos && !!transmissao}
        onFechar={() => setCanaisDaLiveAbertos(false)}
        canais={transmissao?.canais ?? []}
        onConfigurar={onCanais}
        onTentarDeNovo={(id) => transmissaoRef.current?.curso.religar(id)}
        onTirar={tirarCanalDaLive}
      />
    </ModoDireto.Provider>
  );
}
