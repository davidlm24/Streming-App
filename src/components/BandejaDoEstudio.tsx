import { useEffect, useState, type ReactNode } from 'react';
import { Camera, CameraOff, ChevronDown, Circle, CircleAlert, Grid3x3, Mic, MicOff, MonitorUp, MonitorX, QrCode, Square, UserPlus } from 'lucide-react';
import { formatarTempo } from '../lib/graficos';
import { MedidorDeAudio } from './MedidorDeAudio';
import { Button } from './ui/Button';
import { Menu, type ItemDeMenu } from './ui/Menu';
import { cn } from 'cn';
import { Toggle } from './shadcn/toggle';
import { Button as BotaoSh } from './shadcn/button';
import { Kbd } from './shadcn/kbd';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './shadcn/tooltip';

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
}

/** O ícone do aparelho que não veio: o desligado com a marca de alerta, na tinta alta. */
const Indisponivel = ({ children }: { children: ReactNode }) => (
  <span className="relative inline-flex text-[var(--ink-hi)]">
    {children}
    <CircleAlert size={10} aria-hidden="true" className="absolute -right-1.5 -top-1.5 rounded-full bg-[var(--raise)]" />
  </span>
);

/** O tempo gravado até agora, no pulso da bandeja (mono, como a leitura do medidor), e "sem som" quando for o caso. */
function TempoDeGravacao({ inicioEm, semSom }: { inicioEm: number; semSom: boolean }) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="text-xs text-[var(--ink-lo)] max-sm:hidden">
      <span className="font-mono tabular-nums">{formatarTempo(Math.floor((agora - inicioEm) / 1000))}</span>
      {semSom && <> · sem&nbsp;som</>}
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

// Os controles da pílula flutuante: círculos de 44px só com o ícone (a
// palavra vai no title e no leitor de tela). Ligado veste a marca da
// seleção (fundo --sel, ícone --sel-ink) com a sombra de controle — a cor e
// a altura dizem o estado junto do ícone; desligado fica na tinta apagada.
const CONTROLE =
  'min-h-11 w-11 justify-center rounded-full px-0 border-transparent bg-transparent text-[var(--ink-lo)] shadow-none hover:bg-[var(--line)] hover:text-[var(--ink-hi)] aria-pressed:bg-[var(--sel)] aria-pressed:text-[var(--sel-ink)] aria-pressed:shadow-[var(--shadow-ctl)]';

/** A palavra do controle: para o leitor de tela (o olho tem o ícone, o estado e o title). */
const Palavra = ({ children }: { children: ReactNode }) => <span className="sr-only">{children}</span>;

// Celulares não compartilham tela (o navegador não tem getDisplayMedia): lá o
// botão some em vez de abrir um seletor que nunca vem.
const podeCompartilharTela = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;

// ── PILOTO shadcn/ui ───────────────────────────────────────────────────────
// O controle da bandeja em três níveis e com papéis de cor: repouso tonal
// (preenchimento e borda à vista), ligado na cor do papel. O ícone leva a
// palavra embaixo, em vez de só no title.
const BASE_DO_CONTROLE =
  'h-14 min-w-16 flex-col gap-1 rounded-xl border border-[var(--tonal-line)] bg-[var(--tonal)] px-2 text-[var(--ink)] hover:bg-[var(--tonal-hover)] hover:text-[var(--ink-hi)] max-sm:h-11 max-sm:min-w-11 max-sm:px-0';
const PAPEL = {
  // captura (microfone, câmera): ligado é verde; desligado é uma pendência, âmbar
  captura: 'aria-pressed:border-[var(--ok-borda)] aria-pressed:bg-[var(--ok-fill)] aria-pressed:text-[var(--ok)]',
  capturaDesligada: 'border-[var(--aviso-borda)] bg-[var(--aviso-fill)] text-[var(--aviso)] hover:bg-[var(--aviso-fill)] hover:text-[var(--aviso)]',
  // recurso (tela, guias, oferta): ligado é o azul do que está escolhido
  recurso: 'aria-pressed:border-[var(--sel-borda)] aria-pressed:bg-[var(--sel-fill)] aria-pressed:text-[var(--color-n-100)]',
  // gravar: ligado é o carmim da saída
  gravar: 'aria-pressed:border-[var(--color-sig-lift)] aria-pressed:bg-[var(--color-sig)] aria-pressed:text-[var(--color-n-100)]',
} as const;

function Controle({
  papel,
  ligado,
  rotulo,
  dica,
  atalho,
  icone,
  onClick,
  className,
}: {
  papel: 'captura' | 'recurso' | 'gravar';
  ligado: boolean;
  rotulo: string;
  dica: string;
  atalho?: string;
  icone: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Toggle
            pressed={ligado}
            onPressedChange={() => onClick()}
            aria-label={dica}
            className={cn(BASE_DO_CONTROLE, PAPEL[papel], papel === 'captura' && !ligado && PAPEL.capturaDesligada, className)}
          />
        }
      >
        {icone}
        <span className="text-[11px] font-medium leading-none max-sm:hidden">{rotulo}</span>
      </TooltipTrigger>
      <TooltipContent>
        {dica}
        {atalho && <Kbd>{atalho}</Kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

function ComMenu({ children, rotulo, itens }: { children: ReactNode; rotulo: string; itens: ItemDeMenu[] }) {
  return (
    <div className="inline-flex">
      {children}
      {itens.length > 1 && (
        <Menu
          rotulo={rotulo}
          itens={itens}
          gatilho={<ChevronDown size={14} aria-hidden="true" />}
          lado="cima"
          alinhar="esquerda"
          classeDoGatilho="inline-flex h-14 w-7 items-center justify-center rounded-r-xl border border-l-0 border-[var(--tonal-line)] bg-[var(--tonal)] text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--tonal-hover)] hover:text-[var(--ink-hi)] cursor-pointer max-sm:h-11"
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
}: BandejaDoEstudioProps) {
  const dispositivos = useDispositivos(stream);
  const atual = (tipo: Tipo) =>
    (tipo === 'audio' ? stream?.getAudioTracks()[0] : stream?.getVideoTracks()[0])?.getSettings().deviceId;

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

  return (
    <TooltipProvider delay={300}>
      <div
        role="group"
        aria-label="Captura e gravação"
        className="flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-[var(--line-ctl)] bg-[var(--panel)] px-3 py-2.5 shadow-[var(--shadow-float)]"
      >
        {microfoneIndisponivel ? (
          <Controle
            papel="captura"
            ligado={false}
            rotulo="Microfone"
            dica={esperandoAparelhos ? 'Esperando o navegador liberar o microfone' : 'Microfone indisponível, ver o que falta'}
            icone={<MicOff aria-hidden="true" />}
            onClick={onAparelhoIndisponivel}
          />
        ) : (
          <ComMenu rotulo="Escolher o microfone" itens={itensDoMicrofone}>
            <Controle
              papel="captura"
              ligado={!mudo}
              rotulo={mudo ? 'Mudo' : 'Microfone'}
              dica={mudo ? 'Microfone mudo' : 'Microfone'}
              atalho="M"
              icone={mudo ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
              onClick={onAlternarMicrofone}
              className={itensDoMicrofone.length > 1 ? 'rounded-r-none' : undefined}
            />
          </ComMenu>
        )}
        <span className="hidden sm:block">
          <MedidorDeAudio key={versaoDoAudio} stream={stream} mudo={mudo} />
        </span>

        {cameraIndisponivel ? (
          <Controle
            papel="captura"
            ligado={false}
            rotulo="Câmera"
            dica={esperandoAparelhos ? 'Esperando o navegador liberar a câmera' : 'Câmera indisponível, ver o que falta'}
            icone={<CameraOff aria-hidden="true" />}
            onClick={onAparelhoIndisponivel}
          />
        ) : (
          <ComMenu rotulo="Escolher a câmera" itens={itensDaCamera}>
            <Controle
              papel="captura"
              ligado={!cameraDesligada}
              rotulo={cameraDesligada ? 'Desligada' : 'Câmera'}
              dica={cameraDesligada ? 'Câmera desligada' : 'Câmera'}
              atalho="V"
              icone={cameraDesligada ? <CameraOff aria-hidden="true" /> : <Camera aria-hidden="true" />}
              onClick={onAlternarCamera}
              className={itensDaCamera.length > 1 ? 'rounded-r-none' : undefined}
            />
          </ComMenu>
        )}

        {(compartilhando || podeCompartilharTela()) && (
          <Controle
            papel="recurso"
            ligado={compartilhando}
            rotulo="Tela"
            dica={compartilhando ? 'Parar de compartilhar' : 'Compartilhar tela'}
            atalho="T"
            icone={compartilhando ? <MonitorX aria-hidden="true" /> : <MonitorUp aria-hidden="true" />}
            onClick={onAlternarTela}
          />
        )}

        <span aria-hidden="true" className="mx-1 hidden h-8 w-px bg-[var(--line-ctl)] sm:block" />

        <Controle papel="recurso" ligado={mostrarGuias} rotulo="Guias" dica="Guias" icone={<Grid3x3 aria-hidden="true" />} onClick={onAlternarGuias} />
        <Controle
          papel="gravar"
          ligado={gravando}
          rotulo={gravando ? 'Parar' : 'Gravar'}
          dica={gravando ? 'Parar a gravação' : 'Gravar o programa num arquivo .webm, neste computador'}
          atalho="R"
          icone={gravando ? <Square aria-hidden="true" /> : <Circle aria-hidden="true" />}
          onClick={onAlternarGravacao}
        />
        {gravando && inicioDaGravacao !== null && <TempoDeGravacao inicioEm={inicioDaGravacao} semSom={gravandoSemSom} />}

        <span aria-hidden="true" className="mx-1 hidden h-8 w-px bg-[var(--line-ctl)] sm:block" />

        <Controle
          papel="recurso"
          ligado={ofertaNoPrograma}
          rotulo="Oferta"
          dica={ofertaNoPrograma ? 'Oferta no programa: abrir o editor do QR code' : 'Oferta: abrir o editor do QR code'}
          icone={<QrCode aria-hidden="true" />}
          onClick={onOferta}
          className="max-sm:hidden"
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <BotaoSh variant="outline" aria-label="Convidar para a sala (copia o link)" onClick={onConvidar} className={cn(BASE_DO_CONTROLE, 'dark:bg-[var(--tonal)]')} />
            }
          >
            <UserPlus aria-hidden="true" />
            <span className="text-[11px] font-medium leading-none max-sm:hidden">Convidar</span>
          </TooltipTrigger>
          <TooltipContent>Convidar para a sala (copia o link)</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
