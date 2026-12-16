import type React from 'react';
import { MicOff, UserPlus } from 'lucide-react';
import type { PessoaDaSala } from '../lib/sala/malha';
import { useModoDireto } from '../context/ModoDaMesa';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';

/**
 * A faixa da sala, sob o palco (direção D): quem está na chamada, começando
 * por quem opera. Era uma coluna na borda esquerda; virou faixa para o
 * console ter duas colunas e o palco ganhar a largura. Clicar num convidado
 * o põe no palco ou o tira — a conversa continua de qualquer jeito; palco é
 * quem entra nas cenas. Só existe em telas largas: no celular as pessoas
 * moram na ferramenta Pessoas.
 */
interface TrilhoDaSalaProps {
  /** A câmera de quem opera, para o tile "Você". */
  localStream: MediaStream | null;
  /** O nome de quem opera: a inicial fica no tile quando a câmera não mostra ninguém. */
  nome: string;
  cameraDesligada: boolean;
  mudo: boolean;
  pessoas: PessoaDaSala[];
  noPalco: string[];
  /** Pessoas no palco no máximo, contando quem opera (o plano manda). */
  limiteDePessoas: number;
  onPalco: (id: string, entra: boolean) => void;
  /** Copia o link da sala. */
  onConvidar: () => void;
  /** Abre a ferramenta Sala (link novo, detalhes). */
  onAbrirSala: () => void;
}

function Miniatura({ stream, semVideo, inicial, children }: { stream: MediaStream | null; semVideo: boolean; inicial: string; children?: React.ReactNode }) {
  return (
    <span className="relative block aspect-video w-28 overflow-hidden rounded-lg bg-[var(--stage)]">
      {stream && !semVideo ? (
        <video
          ref={(el) => {
            if (el && el.srcObject !== stream) el.srcObject = stream;
          }}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-sm font-medium text-[var(--ink-lo)]">
          {inicial}
        </span>
      )}
      {/* O nome sobre a imagem, como numa chamada: a faixa fica baixa e o palco fica com a altura */}
      {children && (
        <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/80 to-transparent px-1.5 pb-1 pt-3 text-xs text-white">
          {children}
        </span>
      )}
    </span>
  );
}

export function TrilhoDaSala({
  localStream,
  nome,
  cameraDesligada,
  mudo,
  pessoas,
  noPalco,
  limiteDePessoas,
  onPalco,
  onConvidar,
  onAbrirSala,
}: TrilhoDaSalaProps) {
  const direto = useModoDireto();
  const lugares = Math.max(0, limiteDePessoas - 1 - noPalco.length);
  return (
    <aside aria-label="Pessoas na chamada" className="hidden shrink-0 items-center gap-3 overflow-x-auto border-t border-[var(--line)] px-4 py-2.5 lg:flex">
      {/* Quem opera abre a fila: a câmera dele está sempre nas cenas */}
      <div className="shrink-0 p-1">
        <Miniatura stream={localStream} semVideo={cameraDesligada} inicial={nome.charAt(0).toUpperCase() || 'V'}>
          <span className="truncate">Você</span>
          {mudo && <MicOff size={12} aria-label="mudo" className="shrink-0" />}
        </Miniatura>
      </div>

      {pessoas.length === 0 ? (
        <p className="max-w-56 shrink-0 text-pretty text-xs text-[var(--ink-lo)]">Convide alguém: quem abrir o link entra aqui.</p>
      ) : (
        <ul className="flex shrink-0 gap-2">
          {pessoas.map((p) => {
            const estaNoPalco = noPalco.includes(p.id);
            const semLugar = !estaNoPalco && lugares === 0;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onPalco(p.id, !estaNoPalco)}
                  disabled={semLugar}
                  aria-pressed={estaNoPalco}
                  title={
                    semLugar
                      ? `O palco está cheio: o plano põe até ${limiteDePessoas} pessoas na tela, contando você.`
                      : estaNoPalco
                        ? `${p.nome} está no palco, clique para tirar${direto ? ' (sai do programa na hora)' : ''}`
                        : direto
                          ? `Pôr ${p.nome} no programa agora (a cena muda para a Grade)`
                          : `Pôr ${p.nome} no palco (entra na Grade, no preview)`
                  }
                  className={`relative block rounded-xl p-1 text-left outline-offset-2 transition-colors duration-150 ${
                    estaNoPalco ? 'bg-[var(--sel)] ring-1 ring-[var(--sel-line)]' : 'hover:bg-[var(--panel)]'
                  } ${semLugar ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                >
                  <Miniatura stream={p.camera} semVideo={!!p.semVideo} inicial={p.nome.charAt(0).toUpperCase()}>
                    <span className="truncate">{p.nome}</span>
                    {p.mudo && <MicOff size={12} aria-label="mudo" className="shrink-0" />}
                  </Miniatura>
                  <span className={`mt-1 block text-xs ${estaNoPalco ? 'font-medium text-[var(--ink-hi)]' : 'text-[var(--ink-lo)]'}`}>{estaNoPalco ? 'No palco' : 'Na conversa'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <span className="ml-auto flex shrink-0 items-center gap-3">
        <AcaoDeTexto tamanho="xs" sublinhada onClick={onAbrirSala} className="min-h-11">
          Abrir a sala
        </AcaoDeTexto>
        <Button variant="ghost" size="sm" icon={<UserPlus size={14} aria-hidden="true" />} onClick={onConvidar}>
          Convidar
        </Button>
      </span>
    </aside>
  );
}
