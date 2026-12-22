import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, Circle, CircleAlert, Mic, MicOff, MonitorUp, MonitorX, QrCode, Square, Video, VideoOff } from 'lucide-react';
import { formatarTempo } from '../lib/graficos';
import { MedidorDeAudio } from './MedidorDeAudio';
import { ControleDoDock } from './ui/ControleDoDock';
import { Menu, type ItemDeMenu } from './ui/Menu';

type Tipo = 'audio' | 'video';

interface AparelhosDoEstudioProps {
  stream: MediaStream | null;
  mudo: boolean;
  onAlternarMicrofone: () => void;
  cameraDesligada: boolean;
  onAlternarCamera: () => void;
  compartilhando: boolean;
  onAlternarTela: () => void;
  onEscolherDispositivo: (tipo: Tipo, deviceId: string, rotulo: string) => void;
  /** Muda quando a trilha de áudio é trocada dentro do mesmo stream: o medidor passa a ouvir a nova. */
  versaoDoAudio: number;
  /** A gravação local do programa: um .webm que baixa neste computador. */
  gravando: boolean;
  inicioDaGravacao: number | null;
  /** O navegador não liberou o áudio: o arquivo sai só com a imagem, e o ladrilho diz isso. */
  gravandoSemSom: boolean;
  onAlternarGravacao: () => void;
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
    <CircleAlert size={12} aria-hidden="true" className="absolute -right-2.5 -top-1" />
  </span>
);

/** O tempo gravado até agora, dentro do ladrilho: começar a gravar não empurra nada. */
function TempoDeGravacao({ inicioEm }: { inicioEm: number }) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="font-mono text-xs tabular-nums">{formatarTempo(Math.floor((agora - inicioEm) / 1000))}</span>;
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

/**
 * O ladrilho com a escolha do aparelho encostada à direita, quando há mais de
 * um. Com o aparelho parado (`minimo` 1), um só já é uma saída.
 */
function ComMenu({ children, rotulo, itens, minimo = 2 }: { children: ReactNode; rotulo: string; itens: ItemDeMenu[]; minimo?: number }) {
  const temMenu = itens.length >= minimo;
  return (
    <div className={`flex min-w-0 gap-px max-sm:flex-1 ${temMenu ? '[&>button]:rounded-r-none max-sm:grow-[1.75]' : ''}`}>
      {children}
      {temMenu && (
        <Menu
          flutuante
          rotulo={rotulo}
          itens={itens}
          gatilho={<ChevronDown size={14} aria-hidden="true" />}
          alinhar="esquerda"
          classeDoGatilho="inline-flex h-full w-5.5 items-center justify-center rounded-r-xl bg-[var(--panel)] text-[var(--ink-lo)] transition-colors duration-150 hover:bg-[var(--tecla)] hover:text-[var(--ink-hi)] cursor-pointer max-sm:w-11 max-[22.4rem]:w-9"
        />
      )}
    </div>
  );
}

/** A largura de um ladrilho: a palavra mais longa ("Sem microfone") pode alargar o dela. */
const LARGURA = 'min-w-14.5 @min-[55rem]:min-w-15.5 max-sm:w-full max-sm:min-w-0 max-sm:flex-1';

/**
 * Os aparelhos e a saída, no lado direito da barra do palco: microfone com o
 * nível real dentro do ladrilho, câmera, tela, gravar e o atalho da oferta.
 * Convidar mora na coluna Pessoas, e as guias, junto da imagem.
 *
 * O estado muda o ícone, a palavra e a cor, nunca só a cor. O vermelho não
 * entra aqui, nem para gravar: é só do que está no ar.
 */
export function AparelhosDoEstudio({
  stream,
  mudo,
  onAlternarMicrofone,
  cameraDesligada,
  onAlternarCamera,
  compartilhando,
  onAlternarTela,
  onEscolherDispositivo,
  versaoDoAudio,
  gravando,
  inicioDaGravacao,
  gravandoSemSom,
  onAlternarGravacao,
  onOferta,
  ofertaNoPrograma,
  microfoneIndisponivel,
  cameraIndisponivel,
  onAparelhoIndisponivel,
  esperandoAparelhos,
  letrasLigadas,
}: AparelhosDoEstudioProps) {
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

  return (
    <div role="group" aria-label="Aparelhos e gravação" className="flex min-w-0 gap-1 max-sm:w-full max-sm:gap-1.5">
      {microfoneIndisponivel ? (
        // Sem trilha, não há o que ligar: o ladrilho diz que falta e leva ao
        // conserto, e o menu ao lado troca de aparelho aqui mesmo
        <ComMenu rotulo="Escolher o microfone" itens={esperandoAparelhos ? [] : itens('audio')} minimo={1}>
          <ControleDoDock
            tom="aviso"
            rotulo={esperandoAparelhos ? 'Esperando' : 'Sem microfone'}
            detalhe={esperandoAparelhos ? 'o navegador ainda não liberou o microfone' : 'ver o que falta no Preparar'}
            title={esperandoAparelhos ? 'Esperando o navegador liberar o microfone' : 'Microfone indisponível: veja o que falta no Preparar'}
            onClick={onAparelhoIndisponivel}
            icone={<Indisponivel><MicOff size={22} aria-hidden="true" /></Indisponivel>}
            className={LARGURA}
          />
        </ComMenu>
      ) : (
        <ComMenu rotulo="Escolher o microfone" itens={itens('audio')}>
          <ControleDoDock
            tom={mudo ? 'aviso' : 'ok'}
            // Sem aria-pressed: a palavra já muda com o estado, e "Mudo, não
            // pressionado" dizia ao leitor de tela o contrário do que é
            rotulo={mudo ? 'Mudo' : 'Microfone'}
            detalhe={mudo ? 'microfone desligado' : 'ligado'}
            title={`${mudo ? 'Microfone mudo: clique para ligar' : 'Microfone ligado: clique para silenciar'}${letrasLigadas ? ' (tecla M)' : ''}`}
            atalho={letrasLigadas ? 'm' : undefined}
            onClick={onAlternarMicrofone}
            icone={
              mudo ? (
                <MicOff size={22} aria-hidden="true" />
              ) : (
                <>
                  <Mic size={22} aria-hidden="true" />
                  <MedidorDeAudio key={versaoDoAudio} stream={stream} mudo={mudo} />
                </>
              )
            }
            className={LARGURA}
          />
        </ComMenu>
      )}

      {cameraIndisponivel ? (
        <ComMenu rotulo="Escolher a câmera" itens={esperandoAparelhos ? [] : itens('video')} minimo={1}>
          <ControleDoDock
            tom="aviso"
            rotulo={esperandoAparelhos ? 'Esperando' : 'Sem câmera'}
            detalhe={esperandoAparelhos ? 'o navegador ainda não liberou a câmera' : 'ver o que falta no Preparar'}
            title={esperandoAparelhos ? 'Esperando o navegador liberar a câmera' : 'Câmera indisponível: veja o que falta no Preparar'}
            onClick={onAparelhoIndisponivel}
            icone={<Indisponivel><VideoOff size={22} aria-hidden="true" /></Indisponivel>}
            className={LARGURA}
          />
        </ComMenu>
      ) : (
        <ComMenu rotulo="Escolher a câmera" itens={itens('video')}>
          <ControleDoDock
            tom={cameraDesligada ? 'neutro' : 'ok'}
            rotulo={cameraDesligada ? 'Sem vídeo' : 'Câmera'}
            detalhe={cameraDesligada ? 'câmera desligada' : 'ligada'}
            title={`${cameraDesligada ? 'Câmera desligada: clique para ligar' : 'Câmera ligada: clique para desligar'}${letrasLigadas ? ' (tecla V)' : ''}`}
            atalho={letrasLigadas ? 'v' : undefined}
            onClick={onAlternarCamera}
            icone={cameraDesligada ? <VideoOff size={22} aria-hidden="true" /> : <Video size={22} aria-hidden="true" />}
            className={LARGURA}
          />
        </ComMenu>
      )}

      {(compartilhando || podeCompartilharTela()) && (
        <ControleDoDock
          tom={compartilhando ? 'ok' : 'neutro'}
          rotulo={compartilhando ? 'Tela ligada' : 'Tela'}
          detalhe={compartilhando ? 'parar de compartilhar' : 'compartilhar'}
          title={compartilhando ? 'Parar de compartilhar a tela' : 'Compartilhar a tela'}
          onClick={onAlternarTela}
          icone={compartilhando ? <MonitorX size={22} aria-hidden="true" /> : <MonitorUp size={22} aria-hidden="true" />}
          // Num celular o navegador não compartilha tela; no estreito o lugar fica com o que se usa ao vivo
          className={`${LARGURA} ${compartilhando ? '' : 'max-sm:hidden'}`}
        />
      )}

      {/* Gravar é real: o programa composto vira um .webm baixado. O quadrado
          com o tempo diz que anda, e a palavra muda para "Gravando" */}
      <ControleDoDock
        tom={gravando && gravandoSemSom ? 'aviso' : 'neutro'}
        rotulo={gravando ? (gravandoSemSom ? 'Sem som' : 'Gravando') : 'Gravar'}
        detalhe={gravando ? `${gravandoSemSom ? 'gravando só a imagem; ' : ''}clique para parar a gravação` : 'o programa num arquivo .webm, neste computador'}
        title={gravando ? `${gravandoSemSom ? 'Gravando só a imagem, sem som. ' : ''}Parar a gravação` : 'Gravar o programa num arquivo .webm, neste computador'}
        onClick={onAlternarGravacao}
        icone={
          gravando ? (
            <>
              <Square size={13} fill="currentColor" aria-hidden="true" />
              {inicioDaGravacao !== null && <TempoDeGravacao inicioEm={inicioDaGravacao} />}
            </>
          ) : (
            <Circle size={22} aria-hidden="true" />
          )
        }
        className={`${LARGURA} ${gravando && !gravandoSemSom ? 'text-[var(--ink-hi)]' : ''}`}
      />

      <ControleDoDock
        tom={ofertaNoPrograma ? 'ok' : 'neutro'}
        rotulo={ofertaNoPrograma ? 'Oferta ligada' : 'Oferta'}
        detalhe={ofertaNoPrograma ? 'no programa: abrir o editor do QR code' : 'abrir o editor do QR code'}
        title={ofertaNoPrograma ? 'Oferta no programa: abrir o editor do QR code' : 'Oferta: abrir o editor do QR code'}
        onClick={onOferta}
        icone={<QrCode size={22} aria-hidden="true" />}
        className={LARGURA}
      />
    </div>
  );
}
