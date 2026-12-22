import { useEffect, useState, type ReactNode } from 'react';
import { Camera, CameraOff, ChevronDown, Circle, CircleAlert, Grid3x3, Mic, MicOff, MonitorUp, MonitorX, QrCode, Square, UserPlus } from 'lucide-react';
import { formatarTempo } from '../lib/graficos';
import { MedidorDeAudio } from './MedidorDeAudio';
import { ControleDoDock } from './ui/ControleDoDock';
import { Menu, type ItemDeMenu } from './ui/Menu';

type Tipo = 'audio' | 'video';

interface BandejaDoEstudioProps {
  stream: MediaStream | null;
  mudo: boolean;
  onAlternarMicrofone: () => void;
  cameraDesligada: boolean;
  onAlternarCamera: () => void;
  compartilhando: boolean;
  onAlternarTela: () => void;
  mostrarGuias: boolean;
  onAlternarGuias: () => void;
  onEscolherDispositivo: (tipo: Tipo, deviceId: string, rotulo: string) => void;
  /** Muda quando a trilha de áudio é trocada dentro do mesmo stream: o medidor passa a ouvir a nova. */
  versaoDoAudio: number;
  /** A gravação local do programa: um .webm que baixa neste computador. */
  gravando: boolean;
  inicioDaGravacao: number | null;
  /** O navegador não liberou o áudio: o arquivo sai só com a imagem, e o tempo diz isso. */
  gravandoSemSom: boolean;
  onAlternarGravacao: () => void;
  /** Copia o link da sala de convidados (a pílula é o lugar mais à mão de convidar). */
  onConvidar: () => void;
  /** O atalho da oferta: abre o editor do QR code, em Personalizar. */
  onOferta: () => void;
  /** A oferta está no programa agora. */
  ofertaNoPrograma: boolean;
  /** Não há trilha viva do aparelho (o navegador não liberou, não existe, outro programa o prendeu). */
  microfoneIndisponivel: boolean;
  cameraIndisponivel: boolean;
  /** Leva ao que falta e ao conserto (o Preparar). */
  onAparelhoIndisponivel: () => void;
  /** O navegador ainda mostra o pedido de permissão. */
  esperandoAparelhos: boolean;
  /** Os atalhos M e V ligados: a dica de cada botão os conta. */
  letrasLigadas: boolean;
}

/** O ícone do aparelho que não veio: o desligado com a marca de alerta. */
const Indisponivel = ({ children }: { children: ReactNode }) => (
  <span className="relative inline-flex">
    {children}
    <CircleAlert size={11} aria-hidden="true" className="absolute -right-2 -top-2" />
  </span>
);

/**
 * O tempo gravado até agora (mono, como toda leitura), e "sem som" quando for
 * o caso. A partir de 1280px fica ao lado do controle; abaixo disso vira um
 * selo sobre o ladrilho, para o dock não ganhar uma segunda fileira (e o palco
 * não encolher) no instante em que a gravação começa.
 */
function TempoDeGravacao({ inicioEm, semSom, selo = false }: { inicioEm: number; semSom: boolean; selo?: boolean }) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const tempo = formatarTempo(Math.floor((agora - inicioEm) / 1000));
  if (selo) {
    return (
      <span
        className={`pointer-events-none absolute -top-2 compacto:-top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--raise)] px-1.5 font-mono text-xs leading-4 tabular-nums xl:hidden ${semSom ? 'text-[var(--aviso)]' : 'text-[var(--ink-hi)]'}`}
      >
        {semSom && <span aria-hidden="true">▲ </span>}
        {tempo}
        {semSom && <span className="sr-only">, sem som</span>}
      </span>
    );
  }
  return (
    <span className="mt-3.5 compacto:mt-1 self-start whitespace-nowrap text-sm text-[var(--ink-hi)] max-xl:hidden">
      <span className="font-mono tabular-nums">{tempo}</span>
      {semSom && <span className="text-xs text-[var(--aviso)]"> · sem&nbsp;som</span>}
    </span>
  );
}

/**
 * Os aparelhos de verdade, com os nomes que o navegador dá. Os nomes só vêm
 * depois da permissão de câmera, então a lista é relida quando o stream muda.
 */
function useDispositivos(stream: MediaStream | null) {
  const [lista, setLista] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    const md = navigator.mediaDevices;
    if (!md?.enumerateDevices) return;
    const ler = () => md.enumerateDevices().then(setLista).catch(() => setLista([]));
    void ler();
    md.addEventListener?.('devicechange', ler);
    return () => md.removeEventListener?.('devicechange', ler);
  }, [stream]);
  return lista;
}

// Celulares não compartilham tela (o navegador não tem getDisplayMedia): lá o
// controle some em vez de abrir um seletor que nunca vem.
const podeCompartilharTela = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;

/** O divisor entre os grupos do dock (captura · saída · sala). */
const Divisor = () => <span aria-hidden="true" className="mx-1 h-10 compacto:h-8 w-px self-center bg-[var(--fill-2)] max-sm:hidden" />;

/**
 * O controle com a escolha do aparelho encostada à direita, quando há mais de
 * um. Com o aparelho parado (`minimo` 1), um só já é uma saída.
 */
function ComMenu({ children, rotulo, itens, minimo = 2 }: { children: ReactNode; rotulo: string; itens: ItemDeMenu[]; minimo?: number }) {
  return (
    <div className="flex items-start max-sm:justify-center">
      {children}
      {itens.length >= minimo && (
        <Menu
          rotulo={rotulo}
          itens={itens}
          gatilho={<ChevronDown size={14} aria-hidden="true" />}
          lado="cima"
          alinhar="esquerda"
          classeDoGatilho="-ml-2 mt-0.5 inline-flex h-12 compacto:-ml-2.5 compacto:h-7 w-6 items-center justify-center rounded-r-2xl text-[var(--ink-lo)] transition-colors duration-150 hover:bg-[var(--fill-2)] hover:text-[var(--ink-hi)] cursor-pointer"
        />
      )}
    </div>
  );
}

/**
 * A bandeja do console: microfone com o medidor real, câmera, tela e guias.
 * À direita, o que ainda não existe, dito em palavras.
 *
 * Era a ControlTray: cinco microfones e cinco câmeras "Simulado" na lista
 * (o aparelho real nunca aparecia selecionado), convidar por um link que
 * não abre nada, gravar sem gravar, e o selo fixo "HD 1080P · 60 FPS ·
 * AUTO-PIPELINE SECURE".
 */
export function BandejaDoEstudio({
  stream,
  mudo,
  onAlternarMicrofone,
  cameraDesligada,
  onAlternarCamera,
  compartilhando,
  onAlternarTela,
  mostrarGuias,
  onAlternarGuias,
  onEscolherDispositivo,
  versaoDoAudio,
  gravando,
  inicioDaGravacao,
  gravandoSemSom,
  onAlternarGravacao,
  onConvidar,
  onOferta,
  ofertaNoPrograma,
  microfoneIndisponivel,
  cameraIndisponivel,
  onAparelhoIndisponivel,
  esperandoAparelhos,
  letrasLigadas,
}: BandejaDoEstudioProps) {
  const dispositivos = useDispositivos(stream);
  // Uma trilha que parou não está em uso: o menu não pode marcar o aparelho que caiu
  const atual = (tipo: Tipo) => {
    const trilha = tipo === 'audio' ? stream?.getAudioTracks()[0] : stream?.getVideoTracks()[0];
    return trilha?.readyState === 'live' ? trilha.getSettings().deviceId : undefined;
  };

  const itens = (tipo: Tipo): ItemDeMenu[] => {
    const tipoDoNavegador = tipo === 'audio' ? 'audioinput' : 'videoinput';
    const doTipo = dispositivos.filter((d) => d.kind === tipoDoNavegador && d.deviceId);
    const emUso = atual(tipo);
    return doTipo.map((d, i) => {
      const rotulo = d.label || `${tipo === 'audio' ? 'Microfone' : 'Câmera'} ${i + 1}`;
      return {
        rotulo,
        tipo: 'radio' as const,
        marcado: d.deviceId === emUso,
        onSelect: () => onEscolherDispositivo(tipo, d.deviceId, rotulo),
      };
    });
  };

  const itensDoMicrofone = itens('audio');
  const itensDaCamera = itens('video');

  // O ladrilho encosta no menu do aparelho quando ele existe (o canto direito fica reto)
  const juntoDoMenu = (itens: ItemDeMenu[], minimo = 2) => (itens.length >= minimo ? 'sm:rounded-r-md' : '');

  return (
    // O dock do sistema v4: um lugar calmo para a captura, a saída e a sala,
    // separados por espaço e um fio. Cada controle diz a palavra embaixo e
    // acende um ponto quando está ligado.
    <div
      role="group"
      aria-label="Captura e gravação"
      className="flex max-w-full flex-wrap items-start justify-center gap-x-1 gap-y-3 rounded-[var(--radius-4xl)] border border-[var(--line)] bg-[var(--raise)] px-3 pb-2.5 pt-3 shadow-[var(--shadow-float)] compacto:gap-y-1.5 compacto:rounded-2xl compacto:bg-[var(--surface)] compacto:py-1.5 compacto:shadow-none xl:gap-x-2.5 xl:px-4 max-sm:grid max-sm:w-full max-sm:grid-cols-3 max-sm:gap-x-0 max-sm:px-1.5"
    >
      {microfoneIndisponivel ? (
        // Sem trilha, não há o que ligar: o controle diz que falta e leva ao
        // conserto, e o menu ao lado troca de aparelho aqui mesmo
        <ComMenu rotulo="Escolher o microfone" itens={esperandoAparelhos ? [] : itensDoMicrofone} minimo={1}>
          <ControleDoDock
            tom="aviso"
            rotulo={esperandoAparelhos ? 'Esperando' : 'Sem microfone'}
            detalhe={esperandoAparelhos ? 'o navegador ainda não liberou o microfone' : 'ver o que falta no Preparar'}
            title={esperandoAparelhos ? 'Esperando o navegador liberar o microfone' : 'Microfone indisponível: veja o que falta no Preparar'}
            onClick={onAparelhoIndisponivel}
            icone={<Indisponivel><MicOff size={18} aria-hidden="true" /></Indisponivel>}
            className="w-auto min-w-16"
            ladrilhoClassName={esperandoAparelhos ? '' : juntoDoMenu(itensDoMicrofone, 1)}
          />
        </ComMenu>
      ) : (
        <ComMenu rotulo="Escolher o microfone" itens={itensDoMicrofone}>
          <ControleDoDock
            tom={mudo ? 'aviso' : 'ok'}
            // Sem `pressionado`: a palavra já muda com o estado, e "Mudo, não
            // pressionado" dizia ao leitor de tela o contrário do que é
            rotulo={mudo ? 'Mudo' : 'Microfone'}
            detalhe={mudo ? 'microfone desligado' : 'ligado'}
            title={`${mudo ? 'Microfone mudo: clique para ligar' : 'Microfone ligado: clique para silenciar'}${letrasLigadas ? ' (tecla M)' : ''}`}
            atalho={letrasLigadas ? 'm' : undefined}
            onClick={onAlternarMicrofone}
            icone={mudo ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
            ladrilhoClassName={juntoDoMenu(itensDoMicrofone)}
          />
        </ComMenu>
      )}
      {/* O medidor fica para telas com chão: no celular não há largura para ele, e abaixo de 1280px ele encolhe */}
      <span className="mt-4 hidden self-start compacto:mt-1.5 sm:block">
        <MedidorDeAudio key={versaoDoAudio} stream={stream} mudo={mudo} />
      </span>

      {cameraIndisponivel ? (
        <ComMenu rotulo="Escolher a câmera" itens={esperandoAparelhos ? [] : itensDaCamera} minimo={1}>
          <ControleDoDock
            tom="aviso"
            rotulo={esperandoAparelhos ? 'Esperando' : 'Sem câmera'}
            detalhe={esperandoAparelhos ? 'o navegador ainda não liberou a câmera' : 'ver o que falta no Preparar'}
            title={esperandoAparelhos ? 'Esperando o navegador liberar a câmera' : 'Câmera indisponível: veja o que falta no Preparar'}
            onClick={onAparelhoIndisponivel}
            icone={<Indisponivel><CameraOff size={18} aria-hidden="true" /></Indisponivel>}
            className="w-auto min-w-16"
            ladrilhoClassName={esperandoAparelhos ? '' : juntoDoMenu(itensDaCamera, 1)}
          />
        </ComMenu>
      ) : (
        <ComMenu rotulo="Escolher a câmera" itens={itensDaCamera}>
          <ControleDoDock
            tom={cameraDesligada ? 'neutro' : 'ok'}
            rotulo={cameraDesligada ? 'Sem vídeo' : 'Câmera'}
            detalhe={cameraDesligada ? 'câmera desligada' : 'ligada'}
            title={`${cameraDesligada ? 'Câmera desligada: clique para ligar' : 'Câmera ligada: clique para desligar'}${letrasLigadas ? ' (tecla V)' : ''}`}
            atalho={letrasLigadas ? 'v' : undefined}
            onClick={onAlternarCamera}
            icone={cameraDesligada ? <CameraOff size={18} aria-hidden="true" /> : <Camera size={18} aria-hidden="true" />}
            ladrilhoClassName={juntoDoMenu(itensDaCamera)}
          />
        </ComMenu>
      )}

      {(compartilhando || podeCompartilharTela()) && (
        <ControleDoDock
          tom={compartilhando ? 'escolhido' : 'neutro'}
          pressionado={compartilhando}
          rotulo="Tela"
          detalhe={compartilhando ? 'compartilhando; clique para parar' : undefined}
          title={compartilhando ? 'Parar de compartilhar' : 'Compartilhar tela'}
          onClick={onAlternarTela}
          icone={compartilhando ? <MonitorX size={18} aria-hidden="true" /> : <MonitorUp size={18} aria-hidden="true" />}
          // Num celular o navegador não compartilha tela; no estreito o lugar fica com o que se usa ao vivo
          className={compartilhando ? 'max-sm:w-auto max-sm:flex-1' : 'max-sm:hidden'}
        />
      )}

      <Divisor />

      {/* Gravar é real: o programa composto vira um .webm baixado. O tempo ao
          lado diz que anda; o estado está na cor, no ícone e na palavra. */}
      <span className="relative flex self-start max-sm:justify-self-center">
        <ControleDoDock
          tom={gravando ? 'gravando' : 'neutro'}
          pressionado={gravando}
          rotulo={gravando ? 'Gravando' : 'Gravar'}
          detalhe={gravando ? 'clique para parar a gravação' : 'o programa num arquivo .webm, neste computador'}
          title={gravando ? 'Parar a gravação' : 'Gravar o programa num arquivo .webm, neste computador'}
          onClick={onAlternarGravacao}
          icone={gravando ? <Square size={16} fill="currentColor" aria-hidden="true" /> : <Circle size={18} aria-hidden="true" />}
        />
        {gravando && inicioDaGravacao !== null && <TempoDeGravacao inicioEm={inicioDaGravacao} semSom={gravandoSemSom} selo />}
      </span>
      {gravando && inicioDaGravacao !== null && <TempoDeGravacao inicioEm={inicioDaGravacao} semSom={gravandoSemSom} />}
      {/* As guias ajudam a enquadrar; no celular também, numa segunda fileira do dock */}
      <ControleDoDock
        tom={mostrarGuias ? 'escolhido' : 'neutro'}
        pressionado={mostrarGuias}
        rotulo="Guias"
        title={mostrarGuias ? 'Esconder as guias de enquadramento' : 'Mostrar as guias de enquadramento'}
        onClick={onAlternarGuias}
        icone={<Grid3x3 size={18} aria-hidden="true" />}
        className="max-sm:w-auto"
      />

      <Divisor />

      <ControleDoDock
        tom={ofertaNoPrograma ? 'escolhido' : 'neutro'}
        pressionado={ofertaNoPrograma}
        rotulo="Oferta"
        detalhe={ofertaNoPrograma ? 'no programa; abrir o editor do QR code' : 'abrir o editor do QR code'}
        title={ofertaNoPrograma ? 'Oferta no programa: abrir o editor do QR code' : 'Oferta: abrir o editor do QR code'}
        onClick={onOferta}
        icone={<QrCode size={18} aria-hidden="true" />}
        className="max-sm:w-auto max-sm:flex-1"
      />
      {/* Convidar à mão: copia o link da sala; a ferramenta Pessoas tem o resto */}
      <ControleDoDock
        rotulo="Convidar"
        detalhe="copia o link da sala"
        title="Convidar para a sala (copia o link)"
        onClick={onConvidar}
        icone={<UserPlus size={18} aria-hidden="true" />}
        className="max-sm:w-auto max-sm:flex-1"
      />
    </div>
  );
}
