import { MicOff, UserPlus } from 'lucide-react';
import type { PessoaDaSala } from '../lib/sala/malha';
import { leituraDaLigacao, leituraDoLugar, lugarDoConvidado, type LeituraDoLugar, type PalcoDosConvidados } from '../lib/sala/palco';
import { useModoDireto } from '../context/ModoDaMesa';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';

/**
 * A faixa da sala, sob o palco (direção D): quem está na chamada, começando
 * por quem opera. Era uma coluna na borda esquerda; virou faixa para o
 * console ter duas colunas e o palco ganhar a largura. O cartão de um
 * convidado diz a ação que o clique faz ("Pôr no palco", "Tirar do palco"):
 * sem ela, o cartão era um interruptor escondido, e um clique para ver quem
 * é punha a pessoa no ar. Silenciar e tirar da sala ficam na ferramenta
 * Pessoas. Só existe em telas largas: no celular as pessoas moram lá.
 */
interface TrilhoDaSalaProps {
  /** A câmera de quem opera, para o tile "Você". */
  localStream: MediaStream | null;
  /** O nome de quem opera: a inicial fica no tile quando a câmera não mostra ninguém. */
  nome: string;
  cameraDesligada: boolean;
  mudo: boolean;
  pessoas: PessoaDaSala[];
  /** Quem está no palco, e quem o programa mostra e deixa ouvir agora. */
  palco: PalcoDosConvidados;
  /** Pessoas no palco no máximo, contando quem opera (o plano manda). */
  limiteDePessoas: number;
  onPalco: (id: string, entra: boolean) => void;
  /** Copia o link da sala. */
  onConvidar: () => void;
  /** Abre a ferramenta Sala (link novo, detalhes). */
  onAbrirSala: () => void;
}

/** O cartão de uma pessoa (sistema v4): a miniatura, o nome e onde ela está. */
const CARTAO = 'flex h-14 compacto:h-11 items-center gap-2.5 rounded-2xl compacto:rounded-xl border border-[var(--line)] bg-[var(--surface)] py-1.5 pl-1.5 pr-3 compacto:py-1 compacto:pl-1';

function Miniatura({ stream, semVideo, inicial }: { stream: MediaStream | null; semVideo: boolean; inicial: string }) {
  return (
    <span className="relative block aspect-video h-full shrink-0 overflow-hidden rounded-xl bg-[var(--stage)]">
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
    </span>
  );
}

const TOM: Record<LeituraDoLugar['tom'], string> = {
  acento: 'text-[var(--acento)]',
  aviso: 'text-[var(--aviso)]',
  quieto: 'text-[var(--ink-lo)]',
};

/**
 * O nome e a situação ao lado da miniatura: "● No palco" na tinta da marca,
 * "○ Na conversa" apagado e "▲ No palco, fora do programa" em âmbar, quando a
 * programa não o mostra ou não o deixa ouvir.
 */
function Rotulo({ nome, mudo, lugar }: { nome: string; mudo: boolean; lugar: Pick<LeituraDoLugar, 'sinal' | 'palavra' | 'tom'> }) {
  return (
    <span className="flex min-w-0 flex-col gap-0.5 whitespace-nowrap">
      <span className="flex items-center gap-1 text-sm font-medium text-[var(--ink-hi)]">
        <span className="max-w-32 truncate">{nome}</span>
        {mudo && <MicOff size={12} aria-label="mudo" className="shrink-0 text-[var(--aviso)]" />}
      </span>
      <span className={`text-xs ${TOM[lugar.tom]}`}>
        <span aria-hidden="true">{lugar.sinal}</span> {lugar.palavra}
      </span>
    </span>
  );
}

export function TrilhoDaSala({
  localStream,
  nome,
  cameraDesligada,
  mudo,
  pessoas,
  palco,
  limiteDePessoas,
  onPalco,
  onConvidar,
  onAbrirSala,
}: TrilhoDaSalaProps) {
  const direto = useModoDireto();
  const { noPalco } = palco;
  const lugares = Math.max(0, limiteDePessoas - 1 - noPalco.length);
  const noPalcoAgora = pessoas.filter((p) => noPalco.includes(p.id));
  const noBastidor = pessoas.filter((p) => !noPalco.includes(p.id));

  // Um convidado: o cartão inteiro alterna o palco. A palavra e o sinal dizem onde ele está.
  const convidado = (p: PessoaDaSala) => {
    const estaNoPalco = noPalco.includes(p.id);
    const semLugar = !estaNoPalco && lugares === 0;
    return (
      <li key={p.id}>
        <button
          type="button"
          onClick={() => onPalco(p.id, !estaNoPalco)}
          disabled={semLugar}
          title={
            semLugar
              ? `O palco está cheio: o plano põe até ${limiteDePessoas} pessoas na tela, contando você.`
              : estaNoPalco
                ? `${p.nome} está no palco, clique para tirar${direto ? ' (sai do programa na hora)' : ''}`
                : direto
                  ? `Pôr ${p.nome} no programa agora, ao lado de quem já está na cena`
                  : `Pôr ${p.nome} no palco (entra no preview, e no programa pelo corte)`
          }
          className={`${CARTAO} text-left outline-offset-2 transition-colors duration-150 ${
            estaNoPalco ? 'border-[var(--sel-line)] bg-[var(--sel)]' : 'hover:bg-[var(--fill)]'
          } ${semLugar ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
        >
          <Miniatura stream={p.camera} semVideo={!!p.semVideo} inicial={p.nome.charAt(0).toUpperCase()} />
          <Rotulo nome={p.nome} mudo={!!p.mudo} lugar={leituraDaLigacao(p.ligacao) ?? leituraDoLugar(lugarDoConvidado(p.id, palco), direto)} />
          <span className="ml-1 shrink-0 whitespace-nowrap border-l border-[var(--line)] pl-3 text-xs font-medium text-[var(--ink-hi)]">
            {semLugar ? 'Palco cheio' : estaNoPalco ? 'Tirar do palco' : 'Pôr no palco'}
          </span>
        </button>
      </li>
    );
  };

  return (
    <aside
      aria-label="Pessoas na chamada"
      // Numa janela baixa, sem ninguém na sala, a altura é da imagem: "Convidar" está no dock
      className={`${pessoas.length === 0 ? 'compacto:hidden' : ''} hidden shrink-0 items-center gap-3 border-t border-[var(--line)] pr-4 lg:flex`}
    >
      {/* Só as pessoas rolam: "Convidar" fica à vista com o palco cheio */}
      <div className="flex min-w-0 flex-1 items-end gap-6 overflow-x-auto py-3 compacto:py-1 pl-4 pr-1">
        <section aria-labelledby="sala-no-palco" className="flex shrink-0 flex-col gap-1.5 compacto:flex-row compacto:items-center compacto:gap-3">
          <h2 id="sala-no-palco" className="text-xs font-medium text-[var(--ink-lo)]">
            No palco
          </h2>
          <ul className="flex gap-2">
            {/* Quem opera abre o palco: a câmera dele está sempre nas cenas */}
            <li className={CARTAO}>
              <Miniatura stream={localStream} semVideo={cameraDesligada} inicial={nome.charAt(0).toUpperCase() || 'V'} />
              <Rotulo nome="Você" mudo={mudo} lugar={{ sinal: '●', palavra: 'No palco', tom: 'acento' }} />
            </li>
            {noPalcoAgora.map(convidado)}
          </ul>
        </section>

        {(noBastidor.length > 0 || pessoas.length === 0) && (
          <section aria-labelledby="sala-bastidor" className="flex min-w-0 shrink-0 flex-col gap-1.5 compacto:flex-row compacto:items-center compacto:gap-3">
            <h2 id="sala-bastidor" className="text-xs font-medium text-[var(--ink-lo)]">
              Bastidor
            </h2>
            {noBastidor.length === 0 ? (
              <p className="flex h-14 compacto:h-11 max-w-56 items-center text-pretty text-xs text-[var(--ink-lo)]">Convide alguém: quem abrir o link entra aqui.</p>
            ) : (
              <ul className="flex gap-2">{noBastidor.map(convidado)}</ul>
            )}
          </section>
        )}
      </div>

      <span className="flex shrink-0 items-center gap-3">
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
