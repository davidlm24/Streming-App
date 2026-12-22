import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { ICE_PADRAO } from './ice';

/**
 * A sala de convidados: uma malha WebRTC entre navegadores, sem servidor de
 * mídia. Cada pessoa conecta direto a cada outra (quem opera e até meia dúzia
 * de convidados), e a sinalização — ofertas, respostas e presença — passa
 * pelo canal de tempo real do Supabase que o app já usa. O nome do canal
 * carrega um token aleatório: quem tem o link entra, como numa chamada do
 * Meet com o link secreto.
 *
 * O que NÃO passa por aqui: o vídeo e o som, que vão de navegador a
 * navegador (STUN, e um TURN da Cloudflare para redes fechadas quando o
 * link é assinado: lib/sala/ice), e qualquer segredo da conta — o convidado
 * não tem login.
 *
 * Quem liga para quem: só o lado de id menor faz a PRIMEIRA oferta, e o outro
 * (o "educado") espera e responde. Os dois ofereciam ao se descobrirem, e o
 * educado recuava da oferta dele no instante em que o navegador começava a
 * juntar endereços: às vezes o Chrome não recomeçava, a resposta ia sem
 * endereço nenhum e o convidado ficava na sala sem som nem imagem, calado.
 * Depois da primeira troca vale a "perfect negotiation" do WebRTC: qualquer
 * lado oferece (uma tela que entra), e o educado recua se elas se cruzarem.
 *
 * Uma ligação que não se forma recomeça do zero sozinha. Quem liga numera cada
 * tentativa; o outro lado abre uma conexão nova para um número novo e ignora o
 * que sobrou das antigas. Quem só responde pede o recomeço.
 *
 * As descrições vão completas, sem gotejar candidatos: o Realtime tem teto de
 * mensagens por segundo, e uma rajada de candidatos o estouraria.
 *
 * O estado de cada um (nome, mudo, o palco) muda por MENSAGEM, e a presença só
 * o acompanha, racionada: o Realtime fecha o canal de quem atualiza a presença
 * mais de cinco vezes em 30 s, e não o reabre. Silenciar, trocar de cena e pôr
 * dois convidados no palco bastavam: quem opera sumia da sala, e quatro
 * segundos depois todos os convidados caíam da live. A presença continua
 * dizendo quem está na sala, e serve às abas de versão antiga.
 */

/**
 * A ligação de mídia com uma pessoa, que não é a presença dela na sala: alguém
 * pode estar na lista sem que o som e a imagem cheguem. `falhou` é depois de
 * duas tentativas; as próximas continuam sozinhas, mais espaçadas.
 */
export type LigacaoComAPessoa = 'conectando' | 'ligada' | 'falhou';

export interface PessoaDaSala {
  id: string;
  nome: string;
  anfitriao: boolean;
  mudo: boolean;
  semVideo: boolean;
  /** Se o som e a imagem estão mesmo passando entre os dois. */
  ligacao: LigacaoComAPessoa;
  /** A câmera com o microfone, quando já chegou. */
  camera: MediaStream | null;
  /** A tela compartilhada (só o anfitrião compartilha hoje). */
  tela: MediaStream | null;
  /** Só de quem opera: quem está no palco e no programa, e se o programa está no ar. */
  palco: PalcoDaSala | null;
}

/**
 * O que quem opera conta à sala sobre o palco, pela presença: o convidado
 * só sabe se está no ar por aqui. Os ids são os da presença (o `id` da
 * malha de cada um).
 */
export interface PalcoDaSala {
  /** Quem foi posto no palco (entra em todas as cenas). */
  noPalco: string[];
  /** Quem o programa mostra ou deixa ouvir agora: é o que vai aos canais e à gravação. */
  noPrograma: string[];
  /** Destes, quem o público só ouve: a cena mostra só a tela. */
  soVoz: string[];
  /** Quem opera cortou a voz destes no programa: o público não os ouve. */
  silenciados: string[];
  /** O programa está chegando a pelo menos um canal. */
  aoVivo: boolean;
  /** O programa está sendo gravado. */
  gravando: boolean;
}

export interface EstadoDaMalha {
  conectada: boolean;
  pessoas: PessoaDaSala[];
}

interface Meta {
  nome: string;
  anfitriao: boolean;
  mudo: boolean;
  semVideo: boolean;
  /** O id do MediaStream da tela, para o outro lado saber qual trilha é tela. */
  tela: string | null;
  palco: PalcoDaSala | null;
  /** Cresce a cada mudança: a presença, que atrasa, não desfaz o que uma mensagem já contou. 0 numa aba de versão antiga. */
  versao: number;
  [chave: string]: unknown;
}

/** O que passa pelo canal. Tudo depois de `para` é opcional: uma aba de versão antiga só manda e só lê `descricao`. */
interface Sinal {
  de: string;
  para: string;
  descricao?: RTCSessionDescriptionInit;
  /** O número da tentativa a que a descrição pertence. */
  tentativa?: number;
  /** Quem só responde pede a quem liga que recomece. */
  recomecar?: true;
  /** Quem opera tirou esta pessoa da sala. */
  tirado?: true;
}

interface Par {
  pc: RTCPeerConnection;
  meta: Meta | null;
  streams: Map<string, MediaStream>;
  /** Os senders que ESTE lado criou, por origem e tipo ("camera:video"…): a troca de aparelho é um replaceTrack neles. */
  senders: Map<string, RTCRtpSender>;
  fazendoOferta: boolean;
  ignorandoOferta: boolean;
  /** O lado que espera a primeira oferta e recua quando duas se cruzam. */
  educado: boolean;
  sumiu: ReturnType<typeof setTimeout> | null;
  /** O número da tentativa em curso, dado por quem liga; 0 enquanto quem responde não o conhece. */
  tentativa: number;
  abertaEm: number;
  /** A primeira troca desta conexão já começou: daqui em diante os dois lados podem oferecer. */
  trocou: boolean;
  /** Tentativas que não se formaram desde a última ligação boa. */
  falhas: number;
  /** A resposta a uma oferta ainda não saiu: uma oferta nova agora tomaria o lugar dela. */
  respondendo: boolean;
  /** A resposta do outro está sendo aplicada: a oferta que vier logo atrás não é uma colisão. */
  aplicandoResposta: boolean;
  /** Há trilhas a oferecer (a tela compartilhada), e a vez ainda não chegou. */
  ofertaPendente: boolean;
  /** O prazo da tentativa em curso. */
  prazo: ReturnType<typeof setTimeout> | null;
  /** Quando a conexão começou a oscilar ('disconnected'): um tropeço curto não vira "Conectando…". */
  oscilouEm: number;
}

/** Um teto defensivo: nenhum plano chega perto, e um link vazado não abre conexões sem fim. */
const MAX_PARES = 16;

/** Uma ligação boa leva até uns 9 s numa máquina ocupada; passou disto, recomeça. */
const PRAZO_DE_QUEM_LIGA = 15_000;
/** Quem responde dá a quem liga a chance de recomeçar antes de pedir. */
const PRAZO_DE_QUEM_RESPONDE = 18_000;
/** Sem nenhuma oferta até aqui, ela se perdeu no caminho. */
const PRAZO_SEM_OFERTA = 9_000;
/** Depois de falhar, as tentativas seguem sozinhas, neste passo. */
const PRAZO_DEPOIS_DE_FALHAR = 30_000;
const FALHAS_PARA_DIZER = 2;
/** Uma tentativa trocada por outra depois disto não se formou; antes, foi só um recomeço pedido. */
const TENTATIVA_PERDIDA = 10_000;
/** Um pedido de recomeço logo depois de recomeçar já está atendido. */
const RECOMECO_RECENTE = 5_000;
/** Um "disconnected" do WebRTC costuma voltar sozinho em um ou dois segundos. */
const TROPECO = 4_000;
/** O teto do Realtime é de cinco atualizações de presença por pessoa a cada 30 s; na sexta, ele fecha o canal. */
const PRESENCAS_POR_JANELA = 4;
const JANELA_DA_PRESENCA = 31_000;
/** Quem sumiu da presença espera isto antes de sair da sala; com a ligação ainda de pé, espera de novo. */
const ESPERA_DE_QUEM_SUMIU = 4_000;
const DESPEDIDA = 10_000;
/** Um canal que o servidor fechou reabre, cada vez mais devagar. */
const VOLTAR_AO_CANAL = [500, 2_000, 5_000, 15_000];

/** A meta vem de outro navegador: só entra o que tem a forma certa, nos tamanhos certos. */
function sanearMeta(bruta: unknown): Meta | null {
  if (!bruta || typeof bruta !== 'object') return null;
  const m = bruta as Record<string, unknown>;
  return {
    nome: typeof m.nome === 'string' ? m.nome.trim().slice(0, 60) : '',
    anfitriao: m.anfitriao === true,
    mudo: m.mudo === true,
    semVideo: m.semVideo === true,
    tela: typeof m.tela === 'string' ? m.tela.slice(0, 80) : null,
    palco: sanearPalco(m.palco),
    versao: typeof m.versao === 'number' && Number.isFinite(m.versao) ? m.versao : 0,
  };
}

/** Listas curtas de ids curtos: o teto da sala (MAX_PARES) e o tamanho de um UUID com folga. */
function idsSaneados(bruto: unknown): string[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64).slice(0, MAX_PARES);
}

/** O palco vem de outro navegador como qualquer meta: sem a forma certa, não existe. */
export function sanearPalco(bruto: unknown): PalcoDaSala | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const p = bruto as Record<string, unknown>;
  return {
    noPalco: idsSaneados(p.noPalco),
    noPrograma: idsSaneados(p.noPrograma),
    soVoz: idsSaneados(p.soVoz),
    silenciados: idsSaneados(p.silenciados),
    aoVivo: p.aoVivo === true,
    gravando: p.gravando === true,
  };
}

/**
 * Espera o ICE juntar os candidatos (ou 3 s): a descrição vai completa, numa
 * mensagem só. Com TURN, o candidato do relay pede uma ida e volta a mais ao
 * servidor; 2 s cortavam esse candidato em redes lentas.
 */
function esperarCandidatos(pc: RTCPeerConnection): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((pronto) => {
    const prazo = setTimeout(terminar, 3000);
    function mudou() {
      if (pc.iceGatheringState === 'complete') terminar();
    }
    function terminar() {
      clearTimeout(prazo);
      pc.removeEventListener('icegatheringstatechange', mudou);
      pronto();
    }
    pc.addEventListener('icegatheringstatechange', mudou);
  });
}

export class MalhaDaSala {
  private canal: RealtimeChannel | null = null;
  private pares = new Map<string, Par>();
  private minhaMeta: Meta;
  private camera = new MediaStream();
  private telaLocal = new MediaStream();
  private viva = false;
  private conectada = false;
  private iceServers: RTCIceServer[] = ICE_PADRAO;
  /** Ofertas de quem ainda não apareceu na presença: as duas chegam por caminhos diferentes, e a oferta pode vir antes. */
  private adiantadas = new Map<string, { sinal: Sinal; em: number }>();
  /** Quem foi tirado da sala por esta aba: a presença dele ainda dura uns segundos, e não religa. */
  private tirados = new Set<string>();
  /** Quem disse adeus: a presença dele também dura mais uns instantes, e não pode trazê-lo de volta. */
  private despedidas = new Map<string, number>();
  /** O mesmo para o estado: a mensagem pode vir antes de a pessoa aparecer na presença. */
  private metasAdiantadas = new Map<string, Meta>();
  /** Quando a presença foi atualizada nesta janela, e a atualização que espera a vez. */
  private presencas: number[] = [];
  private presencaAgendada: ReturnType<typeof setTimeout> | null = null;
  private voltas = 0;
  private abertoEm = 0;
  private volta: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly supabase: SupabaseClient,
    private readonly token: string,
    readonly id: string,
    opcoes: { nome: string; anfitriao: boolean; aoMudar: (estado: EstadoDaMalha) => void; aoSerTirado?: () => void },
  ) {
    this.minhaMeta = { nome: opcoes.nome, anfitriao: opcoes.anfitriao, mudo: false, semVideo: false, tela: null, palco: null, versao: Date.now() };
    this.aoMudar = opcoes.aoMudar;
    this.aoSerTirado = opcoes.aoSerTirado;
  }

  private readonly aoMudar: (estado: EstadoDaMalha) => void;
  private readonly aoSerTirado?: () => void;
  private avisoAgendado = false;

  /** Entra na sala. O par de sair(); os dois podem se alternar (StrictMode). */
  entrar() {
    if (this.viva) return;
    this.viva = true;
    this.voltas = 0;
    this.abrirCanal();
  }

  private abrirCanal() {
    const canal = this.supabase.channel(`sala:${this.token}`, {
      config: { broadcast: { self: false }, presence: { key: this.id } },
    });
    this.canal = canal;
    this.presencas = [];
    canal.on('broadcast', { event: 'estado' }, ({ payload }) => this.aoEstado(payload as { de?: unknown; meta?: unknown }));
    canal.on('broadcast', { event: 'adeus' }, ({ payload }) => {
      const de = (payload as { de?: unknown } | null)?.de;
      if (typeof de !== 'string') return;
      this.despedidas.set(de, Date.now());
      this.fechar(de);
    });
    canal.on('broadcast', { event: 'sinal' }, ({ payload }) => void this.aoSinal(payload as Sinal));
    canal.on('presence', { event: 'sync' }, () => this.aoPresenca());
    canal.on('presence', { event: 'leave' }, ({ key }) => this.aoSair(String(key)));
    canal.subscribe((situacao) => {
      // O canal que este já trocou ainda avisa que fechou
      if (this.canal !== canal) return;
      if (situacao === 'SUBSCRIBED') {
        this.conectada = true;
        this.abertoEm = Date.now();
        this.presencas = [];
        this.contarEstado();
        this.avisar();
      } else if (situacao === 'CHANNEL_ERROR' || situacao === 'TIMED_OUT' || situacao === 'CLOSED') {
        this.conectada = false;
        this.avisar();
        // Erro e demora o cliente refaz sozinho; um canal fechado pelo servidor, não
        if (situacao === 'CLOSED') this.voltarAoCanal();
      }
    });
  }

  /** As conexões entre os navegadores seguem de pé enquanto o canal volta: só a conversa sobre elas parou. */
  private voltarAoCanal() {
    if (!this.viva || this.volta) return;
    if (Date.now() - this.abertoEm > 60_000) this.voltas = 0;
    const espera = VOLTAR_AO_CANAL[Math.min(this.voltas, VOLTAR_AO_CANAL.length - 1)];
    this.voltas += 1;
    console.warn('O canal da sala fechou; reabrindo.');
    this.volta = setTimeout(() => {
      this.volta = null;
      if (!this.viva) return;
      const velho = this.canal;
      this.canal = null;
      const reabrir = () => {
        if (this.viva && !this.canal) this.abrirCanal();
      };
      if (velho) void this.supabase.removeChannel(velho).then(reabrir, reabrir);
      else reabrir();
    }, espera);
  }

  sair() {
    // Um adeus tira a pessoa da tela dos outros na hora; quem só some (aba fechada) sai pela presença
    if (this.conectada) void this.canal?.send({ type: 'broadcast', event: 'adeus', payload: { de: this.id } });
    this.viva = false;
    this.conectada = false;
    if (this.presencaAgendada) clearTimeout(this.presencaAgendada);
    if (this.volta) clearTimeout(this.volta);
    this.presencaAgendada = null;
    this.volta = null;
    for (const [id] of this.pares) this.fechar(id);
    this.adiantadas.clear();
    this.metasAdiantadas.clear();
    const canal = this.canal;
    this.canal = null;
    if (canal) void this.supabase.removeChannel(canal);
  }

  /**
   * Os servidores ICE (lib/sala/ice): valem para as conexões novas. Uma
   * ligação que ainda não se formou recomeça com eles, para ganhar o relay;
   * uma que já se formou fica como está.
   */
  usarIce(servidores: RTCIceServer[]) {
    if (JSON.stringify(servidores) === JSON.stringify(this.iceServers)) return;
    this.iceServers = servidores;
    for (const [id, par] of this.pares) {
      if (par.pc.connectionState === 'connected') continue;
      if (!par.educado) this.abrirConexao(id, par);
      else if (par.trocou) this.pedirRecomeco(id);
      else {
        try {
          par.pc.setConfiguration({ ...par.pc.getConfiguration(), iceServers: servidores });
        } catch (erro) {
          console.warn('O par não aceitou os servidores ICE novos:', erro);
        }
      }
    }
  }

  /** A pessoa pediu para tentar de novo: recomeça já, e a tela volta a dizer "conectando". */
  tentarDeNovo(id: string) {
    const par = this.pares.get(id);
    if (!par || par.pc.connectionState === 'connected') return;
    par.falhas = 0;
    this.recomecar(id, par);
    this.avisar();
  }

  /**
   * Quem opera tira uma pessoa da sala: a página dela encerra a chamada, e esta
   * aba fecha a conexão de qualquer jeito. Não é um bloqueio: com o mesmo link
   * ela volta, com outro id, até quem opera gerar um link novo.
   */
  tirar(id: string) {
    if (!this.minhaMeta.anfitriao || !this.pares.has(id)) return;
    this.mandar({ para: id, tirado: true });
    this.tirados.add(id);
    this.fechar(id);
  }

  /** A câmera com o microfone desta pessoa. Trocar de aparelho troca as trilhas nas conexões. */
  setCamera(stream: MediaStream | null) {
    this.sincronizar(this.camera, stream ? stream.getTracks() : []);
  }

  /** A tela compartilhada (o anfitrião). Os outros a veem como uma tela, pelo id no presence. */
  setTela(stream: MediaStream | null) {
    this.sincronizar(this.telaLocal, stream ? stream.getVideoTracks() : []);
    this.retrack({ tela: stream ? this.telaLocal.id : null });
  }

  /** O estado que os outros mostram ao lado do nome (o som e o vídeo seguem pela trilha, habilitada ou não). */
  setEstado(estado: { mudo?: boolean; semVideo?: boolean }) {
    this.retrack(estado);
  }

  /** Quem opera conta à sala o que o palco mostra; repetir o mesmo retrato não gasta mensagem. */
  setPalco(palco: PalcoDaSala) {
    if (!this.minhaMeta.anfitriao) return;
    if (JSON.stringify(palco) === JSON.stringify(this.minhaMeta.palco)) return;
    this.retrack({ palco });
  }

  private retrack(parte: Partial<Meta>) {
    this.minhaMeta = { ...this.minhaMeta, ...parte, versao: Math.max(Date.now(), this.minhaMeta.versao + 1) };
    this.contarEstado();
  }

  /** Conta o estado à sala: a mensagem vai na hora, e a presença quando couber na cota. */
  private contarEstado() {
    if (!this.canal || !this.conectada) return;
    void this.canal.send({ type: 'broadcast', event: 'estado', payload: { de: this.id, meta: this.minhaMeta } });
    if (this.presencaAgendada) return; // a que espera a vez leva o estado mais novo
    const agora = Date.now();
    this.presencas = this.presencas.filter((em) => agora - em < JANELA_DA_PRESENCA);
    if (this.presencas.length < PRESENCAS_POR_JANELA) {
      this.presencas.push(agora);
      void this.canal.track(this.minhaMeta);
      return;
    }
    this.presencaAgendada = setTimeout(() => {
      this.presencaAgendada = null;
      this.atualizarPresenca();
    }, this.presencas[0] + JANELA_DA_PRESENCA - agora);
  }

  private atualizarPresenca() {
    if (!this.canal || !this.conectada) return;
    this.presencas = [...this.presencas.filter((em) => Date.now() - em < JANELA_DA_PRESENCA), Date.now()];
    void this.canal.track(this.minhaMeta);
  }

  /** O estado de alguém, por mensagem. Só quem está na presença tem par; o de quem ainda vai aparecer espera. */
  private aoEstado({ de, meta }: { de?: unknown; meta?: unknown }) {
    if (!this.viva || typeof de !== 'string' || !de || de === this.id) return;
    const nova = sanearMeta(meta);
    if (!nova) return;
    const par = this.pares.get(de);
    if (!par) {
      if (this.metasAdiantadas.size < MAX_PARES) this.metasAdiantadas.set(de, nova);
      return;
    }
    this.receberMeta(par, nova);
    this.avisar();
  }

  private receberMeta(par: Par, nova: Meta | null | undefined) {
    if (nova && (!nova.versao || nova.versao >= (par.meta?.versao ?? 0))) par.meta = nova;
  }

  /**
   * Deixa o stream local com exatamente estas trilhas e repete isso em cada
   * conexão. Cada origem e tipo ("camera:video", "camera:audio",
   * "tela:video") tem o SEU sender, criado por este lado: trocar de aparelho
   * é um replaceTrack nele (sem renegociar), e uma origem nova é um addTrack
   * (renegociando). Nunca se reaproveita um transceiver criado pela oferta do
   * outro lado: ele nasce recvonly e sem stream, e um replaceTrack ali não
   * envia nada — era o furo que deixava o convidado sem a imagem de quem
   * opera quando a sala enchia antes da câmera.
   */
  private sincronizar(local: MediaStream, trilhas: MediaStreamTrack[]) {
    for (const velha of local.getTracks()) if (!trilhas.includes(velha)) local.removeTrack(velha);
    for (const nova of trilhas) if (!local.getTracks().includes(nova)) local.addTrack(nova);
    for (const par of this.pares.values()) this.sincronizarPar(par);
  }

  private sincronizarPar(par: Par) {
    for (const [origem, local] of [['camera', this.camera], ['tela', this.telaLocal]] as const) {
      const tipos = new Set(local.getTracks().map((t) => t.kind));
      for (const trilha of local.getTracks()) {
        const chave = `${origem}:${trilha.kind}`;
        const sender = par.senders.get(chave);
        if (sender) {
          if (sender.track !== trilha) void sender.replaceTrack(trilha).catch(() => {});
        } else {
          par.senders.set(chave, par.pc.addTrack(trilha, local));
        }
      }
      // A origem que ficou sem trilha deste tipo para de enviar, mas guarda o lugar
      for (const [chave, sender] of par.senders) {
        if (chave.startsWith(`${origem}:`) && !tipos.has(chave.split(':')[1]) && sender.track) {
          void sender.replaceTrack(null).catch(() => {});
        }
      }
    }
  }

  // ── A presença: quem está na sala ────────────────────────────────────────

  private aoPresenca() {
    const canal = this.canal;
    if (!canal || !this.viva) return;
    const presentes = canal.presenceState() as Record<string, unknown[]>;
    let chegouAlguem = false;
    for (const [id, metas] of Object.entries(presentes)) {
      if (id === this.id || this.tirados.has(id) || Date.now() - (this.despedidas.get(id) ?? 0) < DESPEDIDA || (!this.pares.has(id) && this.pares.size >= MAX_PARES)) continue;
      if (!this.pares.has(id)) chegouAlguem = true;
      const par = this.pares.get(id) ?? this.criarPar(id);
      if (par.sumiu) {
        clearTimeout(par.sumiu);
        par.sumiu = null;
      }
      this.receberMeta(par, sanearMeta(metas[0]));
      this.receberMeta(par, this.metasAdiantadas.get(id));
      this.metasAdiantadas.delete(id);
      const adiantada = this.adiantadas.get(id);
      if (adiantada) {
        this.adiantadas.delete(id);
        if (Date.now() - adiantada.em < PRAZO_DE_QUEM_LIGA) void this.aoSinal(adiantada.sinal);
      }
    }
    // Quem chegou leu o estado pela presença, que pode estar atrasada
    if (chegouAlguem && this.conectada) void canal.send({ type: 'broadcast', event: 'estado', payload: { de: this.id, meta: this.minhaMeta } });
    this.avisar();
  }

  private aoSair(id: string) {
    const par = this.pares.get(id);
    if (!par || par.sumiu) return;
    // A presença pisca em reconexões: só some de verdade quem ficou fora uns
    // segundos E já não tem ligação. Com o som e a imagem passando, a pessoa está
    // ali; o que caiu foi só o canal, e tirá-la a derrubaria da live.
    const conferir = () => {
      if (this.pares.get(id) !== par) return;
      if (par.pc.connectionState === 'connected') par.sumiu = setTimeout(conferir, ESPERA_DE_QUEM_SUMIU);
      else this.fechar(id);
    };
    par.sumiu = setTimeout(conferir, ESPERA_DE_QUEM_SUMIU);
    this.avisar();
  }

  private criarPar(id: string): Par {
    // O `pc` nasce em abrirConexao, como em cada recomeço
    const par = {
      meta: null,
      streams: new Map(),
      senders: new Map(),
      fazendoOferta: false,
      ignorandoOferta: false,
      educado: this.id > id,
      sumiu: null,
      tentativa: 0,
      abertaEm: 0,
      trocou: false,
      falhas: 0,
      respondendo: false,
      aplicandoResposta: false,
      ofertaPendente: false,
      prazo: null,
      oscilouEm: 0,
    } as Omit<Par, 'pc'> as Par;
    this.pares.set(id, par);
    this.abrirConexao(id, par);
    return par;
  }

  /**
   * Abre uma conexão nova com a pessoa, no lugar da que houver. `numero` é o da
   * tentativa, para quem responde; quem liga dá o próprio, sempre maior que o
   * anterior (a hora: ela segue crescendo se o par for recriado).
   */
  private abrirConexao(id: string, par: Par, numero = 0) {
    this.soltarConexao(par);
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    par.pc = pc;
    par.streams = new Map();
    par.senders = new Map();
    par.fazendoOferta = false;
    par.ignorandoOferta = false;
    par.trocou = false;
    par.respondendo = false;
    par.aplicandoResposta = false;
    par.ofertaPendente = false;
    par.abertaEm = Date.now();
    par.tentativa = par.educado ? numero : Math.max(Date.now(), par.tentativa + 1);

    pc.ontrack = (evento) => {
      for (const stream of evento.streams) {
        par.streams.set(stream.id, stream);
        stream.onremovetrack = () => this.avisar();
      }
      this.avisar();
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        par.falhas = 0;
        this.soltarPrazo(par);
        this.oferecerPendente(id, par);
      } else if (pc.connectionState === 'disconnected') {
        par.oscilouEm = Date.now();
        setTimeout(() => this.avisar(), TROPECO);
      } else if (pc.connectionState === 'failed') {
        // Antes a conexão era fechada aqui e nada a refazia: a pessoa sumia da sala com a página dela aberta
        par.falhas += 1;
        this.recomecar(id, par);
      }
      this.avisar();
    };
    pc.onnegotiationneeded = () => {
      // Quem responde espera a primeira oferta: as trilhas dele entram na resposta
      if (par.educado && !par.trocou) return;
      // Quem entrava com a tela já compartilhada nunca conectava: o estúdio tinha
      // mais trilhas do que a oferta pedia, e a oferta delas saía no lugar da resposta
      par.ofertaPendente = true;
      this.oferecerPendente(id, par);
    };

    this.sincronizarPar(par);
    if (!par.educado) {
      // Som e imagem têm lugar na primeira oferta mesmo sem câmera nem microfone
      // deste lado: sem isso não haveria o que oferecer, e o outro não teria onde responder
      for (const tipo of ['audio', 'video'] as const) {
        if (!par.senders.has(`camera:${tipo}`)) pc.addTransceiver(tipo, { direction: 'recvonly' });
      }
    }
    this.marcarPrazo(id, par);
  }

  private soltarConexao(par: Par) {
    if (!par.pc) return;
    par.pc.onnegotiationneeded = null;
    par.pc.onconnectionstatechange = null;
    par.pc.ontrack = null;
    par.pc.close();
  }

  /** Oferece as trilhas que esperam: quem responde, só com a ligação formada; ninguém, no meio de uma resposta. */
  private oferecerPendente(id: string, par: Par) {
    if (!par.ofertaPendente || par.respondendo || (par.educado && par.pc.connectionState !== 'connected')) return;
    par.ofertaPendente = false;
    // Fora do repouso, o navegador pede a negociação de novo quando voltar a ele
    if (par.pc.signalingState === 'stable') void this.oferecer(id, par, par.pc);
  }

  private async oferecer(id: string, par: Par, pc: RTCPeerConnection) {
    try {
      par.fazendoOferta = true;
      await pc.setLocalDescription();
      await esperarCandidatos(pc);
      // Um recuo educado no meio da espera já mandou a resposta por aoSinal: não repete
      if (par.pc === pc && pc.signalingState === 'have-local-offer' && pc.localDescription?.type === 'offer') this.descrever(id, par, pc.localDescription);
    } catch (erro) {
      if (par.pc === pc) console.warn('A oferta ao par não saiu:', erro);
    } finally {
      if (par.pc === pc) par.fazendoOferta = false;
    }
  }

  // ── A ligação que não se forma ───────────────────────────────────────────

  private soltarPrazo(par: Par) {
    if (par.prazo) clearTimeout(par.prazo);
    par.prazo = null;
  }

  private marcarPrazo(id: string, par: Par) {
    this.soltarPrazo(par);
    const espera =
      par.falhas >= FALHAS_PARA_DIZER ? PRAZO_DEPOIS_DE_FALHAR : !par.educado ? PRAZO_DE_QUEM_LIGA : par.trocou ? PRAZO_DE_QUEM_RESPONDE : PRAZO_SEM_OFERTA;
    par.prazo = setTimeout(() => {
      par.prazo = null;
      if (this.pares.get(id) !== par || par.pc.connectionState === 'connected') return;
      par.falhas += 1;
      this.recomecar(id, par);
      this.avisar();
    }, espera);
  }

  /**
   * O outro lado desistiu primeiro e está trocando a tentativa: ela conta aqui
   * também, ou a página deste diria "Conectando" para sempre. A que falhou
   * (`failed`) já foi contada quando falhou.
   */
  private contarSePerdida(par: Par) {
    const estado = par.pc.connectionState;
    if (par.trocou && (estado === 'new' || estado === 'connecting') && Date.now() - par.abertaEm > TENTATIVA_PERDIDA) par.falhas += 1;
  }

  /** Quem liga abre outra conexão; quem responde pede, e volta a esperar. */
  private recomecar(id: string, par: Par) {
    if (!par.educado) {
      this.abrirConexao(id, par);
      return;
    }
    // Uma aba de versão antiga não entende o pedido, e sem câmera ela não oferece:
    // na segunda espera sem oferta nenhuma, este lado oferece, como era antes
    if (!par.trocou && par.tentativa === 0 && par.falhas >= FALHAS_PARA_DIZER && par.pc.signalingState === 'stable') void this.oferecer(id, par, par.pc);
    this.pedirRecomeco(id);
    par.abertaEm = Date.now(); // esta espera já foi contada
    this.marcarPrazo(id, par);
  }

  private pedirRecomeco(id: string) {
    this.mandar({ para: id, recomecar: true });
  }

  private fechar(id: string) {
    const par = this.pares.get(id);
    if (!par) return;
    if (par.sumiu) clearTimeout(par.sumiu);
    this.soltarPrazo(par);
    this.pares.delete(id);
    this.soltarConexao(par);
    this.avisar();
  }

  // ── A sinalização: descrições completas, uma mensagem por oferta ─────────

  private mandar(sinal: Omit<Sinal, 'de'>) {
    void this.canal?.send({ type: 'broadcast', event: 'sinal', payload: { de: this.id, ...sinal } });
  }

  private descrever(para: string, par: Par, descricao: RTCSessionDescriptionInit) {
    this.mandar({ para, descricao, ...(par.tentativa ? { tentativa: par.tentativa } : {}) });
  }

  private async aoSinal(sinal: Sinal) {
    if (!this.viva || !sinal || sinal.para !== this.id || typeof sinal.de !== 'string' || !sinal.de || this.tirados.has(sinal.de)) return;
    const descricao = sinal.descricao;
    // Só quem está na presença negocia: um "de" inventado não abre conexão nenhuma
    const presente = this.pares.has(sinal.de) || Boolean((this.canal?.presenceState() as Record<string, unknown>)?.[sinal.de]);
    if (!presente) {
      if (descricao?.type === 'offer' && this.adiantadas.size < MAX_PARES) this.adiantadas.set(sinal.de, { sinal, em: Date.now() });
      return;
    }
    if (sinal.tirado === true) {
      // Só quem opera tira alguém, e só um convidado sai assim
      if (!this.minhaMeta.anfitriao && this.pares.get(sinal.de)?.meta?.anfitriao) this.aoSerTirado?.();
      return;
    }
    if (sinal.recomecar === true) {
      const par = this.pares.get(sinal.de);
      if (par && !par.educado && Date.now() - par.abertaEm > RECOMECO_RECENTE) {
        this.contarSePerdida(par);
        this.abrirConexao(sinal.de, par);
      }
      this.avisar();
      return;
    }
    if (!descricao || typeof descricao.type !== 'string') return;
    if (!this.pares.has(sinal.de) && this.pares.size >= MAX_PARES) return;
    const par = this.pares.get(sinal.de) ?? this.criarPar(sinal.de);

    // Sem número é uma aba de versão antiga: vale a conexão que houver
    const numero = typeof sinal.tentativa === 'number' && Number.isFinite(sinal.tentativa) ? sinal.tentativa : null;
    if (numero !== null && numero !== par.tentativa) {
      // Só quem liga abre tentativas; o resto é sobra de uma que já acabou
      if (!par.educado || descricao.type !== 'offer' || numero < par.tentativa) return;
      if (par.tentativa === 0 && !par.trocou && par.pc.signalingState === 'stable') par.tentativa = numero;
      else {
        this.contarSePerdida(par);
        this.abrirConexao(sinal.de, par, numero);
        this.avisar();
      }
    }
    const { pc } = par;
    try {
      const ofertasSeCruzaram = descricao.type === 'offer' && (par.fazendoOferta || (pc.signalingState !== 'stable' && !par.aplicandoResposta));
      par.ignorandoOferta = !par.educado && ofertasSeCruzaram;
      if (par.ignorandoOferta) return;
      const primeira = !par.trocou;
      par.trocou = true;
      if (primeira && pc.connectionState !== 'connected') this.marcarPrazo(sinal.de, par);
      par.respondendo = descricao.type === 'offer';
      par.aplicandoResposta = descricao.type === 'answer';
      await pc.setRemoteDescription(descricao);
      if (par.pc === pc) par.aplicandoResposta = false;
      if (descricao.type === 'offer') {
        await pc.setLocalDescription();
        await esperarCandidatos(pc);
        if (par.pc === pc && pc.localDescription?.type === 'answer') this.descrever(sinal.de, par, pc.localDescription);
      }
    } catch (erro) {
      if (par.pc === pc) console.warn('A negociação com o par falhou:', erro);
    } finally {
      if (par.pc === pc) {
        par.respondendo = false;
        par.aplicandoResposta = false;
        this.oferecerPendente(sinal.de, par);
      }
    }
  }

  private ligacaoDe(par: Par): LigacaoComAPessoa {
    const estado = par.pc.connectionState;
    if (estado === 'connected' || (estado === 'disconnected' && Date.now() - par.oscilouEm < TROPECO - 100)) return 'ligada';
    return par.falhas >= FALHAS_PARA_DIZER ? 'falhou' : 'conectando';
  }

  // ── O retrato da sala para a tela ────────────────────────────────────────

  private avisar() {
    if (this.avisoAgendado) return;
    this.avisoAgendado = true;
    queueMicrotask(() => {
      this.avisoAgendado = false;
      if (!this.viva) return;
      this.aoMudar({ conectada: this.conectada, pessoas: this.pessoas() });
    });
  }

  pessoas(): PessoaDaSala[] {
    const lista: PessoaDaSala[] = [];
    for (const [id, par] of this.pares) {
      // Quem piscou na presença (reconexão) continua no retrato até o prazo de fechar
      const vivos = [...par.streams.values()].filter((s) => s.getTracks().some((t) => t.readyState === 'live'));
      const tela = vivos.find((s) => s.id === par.meta?.tela) ?? null;
      const camera = vivos.find((s) => s !== tela) ?? null;
      lista.push({
        id,
        nome: par.meta?.nome?.trim() || 'Convidado',
        anfitriao: par.meta?.anfitriao === true,
        mudo: par.meta?.mudo === true,
        semVideo: par.meta?.semVideo === true,
        ligacao: this.ligacaoDe(par),
        camera,
        tela,
        // O palco só vale de quem opera: um convidado não diz quem está no ar
        palco: par.meta?.anfitriao === true ? par.meta.palco : null,
      });
    }
    return lista.sort((a, b) => (a.anfitriao === b.anfitriao ? a.nome.localeCompare(b.nome) : a.anfitriao ? -1 : 1));
  }
}
