import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { mostraPessoas, precisaDaTela, type Cena } from '../lib/cenas';
import { useModoDireto } from '../context/ModoDaMesa';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';

export type Transicao = 'corte' | 'fusao';

/** O corte travado: a cena do preview não tem o que mostrar, e isto diz por quê (e o conserto). */
export interface BloqueioDoCorte {
  motivo: string;
  acao?: { rotulo: string; onClick: () => void };
}

/** Alerta + frase na tinta alta, e o conserto ao lado quando houver um. */
export function AvisoDoBloqueio({ bloqueio, className = '' }: { bloqueio: BloqueioDoCorte; className?: string }) {
  return (
    <div className={`text-pretty text-xs text-[var(--ink-hi)] ${className}`}>
      <p className="flex items-start gap-1.5">
        <CircleAlert size={14} aria-hidden="true" className="mt-px shrink-0 text-[var(--aviso)]" />
        <span>{bloqueio.motivo}</span>
      </p>
      {bloqueio.acao && (
        <AcaoDeTexto tamanho="xs" sublinhada onClick={bloqueio.acao.onClick} className="ml-5 mt-1 min-h-8">
          {bloqueio.acao.rotulo}
        </AcaoDeTexto>
      )}
    </div>
  );
}

/** A duração da fusão, em ms. É a que o monitor de programa usa (FUSAO_NO_PALCO_MS copia). */
export const DURACAO_DA_FUSAO = 400;

/** Corte e Fusão: levam o preview ao programa. Moram logo abaixo do preview, do tamanho de teclas. */
export function BotoesDeTransicao({
  temMudanca,
  cortando,
  bloqueio = null,
  onCortar,
}: {
  temMudanca: boolean;
  cortando: boolean;
  /** A cena do preview não tem o que mostrar: as teclas apagam (o aviso visível fica na lista do próximo corte). */
  bloqueio?: BloqueioDoCorte | null;
  onCortar: (transicao: Transicao) => void;
}) {
  const parado = !temMudanca || cortando || bloqueio !== null;
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="ghost" onClick={() => onCortar('corte')} disabled={parado} title="Troca na hora" className="min-h-11 font-semibold">
          Corte
        </Button>
        <Button variant="ghost" onClick={() => onCortar('fusao')} disabled={parado} title={`Troca dissolvendo, em ${DURACAO_DA_FUSAO} ms`} className="min-h-11 font-semibold">
          Fusão
        </Button>
      </div>
      {/* O motivo visível mora na lista logo abaixo (ProximoCorte); aqui vai só ao leitor de tela */}
      {bloqueio && temMudanca && <p className="sr-only">{bloqueio.motivo}</p>}
    </div>
  );
}

// ── Os diagramas das cenas ───────────────────────────────────────────────────
// Cada cena é a partição do palco, em 40 × 24: o bloco cheio com uma cabeça é
// a câmera, o vazado com linhas é a tela. Só caixas, os seis pareciam iguais.
// `--chapa` é a cor de trás: a cabeça é um recorte.

function Camera({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const cx = x + w / 2;
  const r = Math.min(w, h) * 0.17;
  const ombro = r * 2.1;
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={2} fill="currentColor" />
      <circle cx={cx} cy={y + h * 0.4} r={r} fill="var(--chapa)" />
      <path d={`M${cx - ombro} ${y + h}a${ombro} ${ombro * 0.95} 0 0 1 ${2 * ombro} 0z`} fill="var(--chapa)" />
    </>
  );
}

function Tela({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <>
      <rect x={x + 0.75} y={y + 0.75} width={w - 1.5} height={h - 1.5} rx={2} fill="none" stroke="currentColor" strokeWidth="1.5" />
      {w > 10 && h > 11 && (
        <path d={`M${x + 3.5} ${y + 5}h${Math.max(3, w * 0.45)}M${x + 3.5} ${y + 8.5}h${Math.max(2, w * 0.3)}`} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      )}
    </>
  );
}

const DESENHO: Record<string, ReactNode> = {
  'cena-camera': <Camera x={0} y={0} w={40} h={24} />,
  'cena-tela-e-camera': (
    <>
      <Tela x={0} y={0} w={40} h={24} />
      <rect x={23} y={10.5} width={17} height={13.5} fill="var(--chapa)" />
      <Camera x={25} y={12.5} w={15} h={11.5} />
    </>
  ),
  'cena-lado-a-lado': (
    <>
      <Tela x={0} y={0} w={25} h={24} />
      <Camera x={27} y={4} w={13} h={16} />
    </>
  ),
  'cena-metades': (
    <>
      <Camera x={0} y={3} w={19} h={18} />
      <Tela x={21} y={3} w={19} h={18} />
    </>
  ),
  'cena-camera-em-destaque': (
    <>
      <Camera x={0} y={0} w={25} h={24} />
      <Tela x={27} y={5} w={13} h={14} />
    </>
  ),
  'cena-tela': <Tela x={0} y={0} w={40} h={24} />,
};

function DiagramaDaCena({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 40 24" width="40" height="24" aria-hidden="true" focusable="false" className="shrink-0">
      {DESENHO[id] ?? DESENHO['cena-tela']}
    </svg>
  );
}

interface CenasDoPalcoProps {
  cenas: Cena[];
  idDoPrograma: string;
  idDoPreview: string;
  /** A tela está sendo compartilhada (ou um clipe/PDF no lugar dela): sem ela, as cenas com tela avisam no title. */
  temTela: boolean;
  /** Há convidados no palco: eles entram em toda cena com gente, e só com a voz na que mostra só a tela. */
  comConvidados: boolean;
  onEscolher: (cena: Cena) => void;
}

/**
 * As cenas, no lado esquerdo da barra do palco: o diagrama e o nome. No modo
 * direto (o padrão) o clique já corta, e a acesa é a que está no programa. Na
 * mesa de corte, a acesa é a do preview, e a do programa leva "no programa" no nome
 * acessível e um traço embaixo. O resto do estado vai em palavras no nome
 * acessível e na dica.
 */
export function CenasDoPalco({ cenas, idDoPrograma, idDoPreview, temTela, comConvidados, onEscolher }: CenasDoPalcoProps) {
  const direto = useModoDireto();
  return (
    <section aria-label="Cenas" className="min-w-0 max-sm:w-full">
      <ul className="flex gap-0.5 @min-[55rem]:gap-1 max-sm:grid max-sm:grid-cols-3 max-sm:gap-1.5">
        {cenas.map((cena, i) => {
          const noPreview = cena.id === idDoPreview;
          const noPrograma = cena.id === idDoPrograma;
          const semTela = precisaDaTela(cena) && !temTela;
          const estado = [noPrograma && 'no programa', noPreview && !direto && 'no preview', semTela && 'sem tela compartilhada', comConvidados && (mostraPessoas(cena.fontes) ? 'com os convidados' : 'dos convidados, só a voz')]
            .filter(Boolean)
            .join(', ');
          return (
            <li key={cena.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onEscolher(cena)}
                aria-current={noPreview ? 'true' : undefined}
                aria-label={estado ? `${cena.nome} (${estado})` : cena.nome}
                aria-keyshortcuts={`Alt+${i + 1}`}
                title={`${estado ? `${cena.nome} · ${estado}` : cena.nome} (Alt + ${i + 1})`}
                className={`relative flex h-17 w-15.5 flex-col items-center gap-1 rounded-xl border px-0.5 pt-1.5 text-center text-xs font-medium leading-3.5 transition-colors duration-150 cursor-pointer @min-[55rem]:w-16.5 max-sm:h-12 max-sm:w-full max-sm:flex-row max-sm:gap-2 max-sm:px-2 max-sm:py-0 max-sm:text-left max-[22.4rem]:h-17 max-[22.4rem]:flex-col max-[22.4rem]:gap-1 max-[22.4rem]:px-0.5 max-[22.4rem]:pt-1.5 max-[22.4rem]:text-center ${
                  noPreview
                    ? '[--chapa:var(--sel)] border-[var(--sel-line)] bg-[var(--sel)] text-[var(--ink-hi)]'
                    : '[--chapa:var(--surface)] border-transparent text-[var(--ink-lo)] hover:[--chapa:var(--panel)] hover:bg-[var(--panel)] hover:text-[var(--ink-hi)] max-sm:border-[var(--line)] max-sm:bg-[var(--surface)]'
                }`}
              >
                {/* Só o diagrama apaga: o nome continua legível */}
                <span className={`flex ${semTela ? 'opacity-60' : ''}`}>
                  <DiagramaDaCena id={cena.id} />
                </span>
                <span className="min-w-0">{cena.curto}</span>
                {noPrograma && !noPreview && <span aria-hidden="true" className="absolute inset-x-4 bottom-0.5 h-0.5 rounded-full bg-[var(--ink-hi)]" />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * A barra do palco: UMA barra sob o programa, com as cenas de um lado e os
 * aparelhos do outro. Eram três (a fileira de cenas, a pílula flutuante e a
 * faixa da sala), que disputavam a mesma altura com a imagem. Numa coluna
 * estreita as duas metades quebram em duas linhas, em vez de cortar um botão.
 */
export function BarraDoPalco({ cenas, aparelhos }: { cenas: ReactNode; aparelhos?: ReactNode }) {
  return (
    <div className="@container max-lg:px-2 max-lg:pt-2.5">
      <div className="flex flex-wrap items-stretch justify-between gap-x-3 gap-y-1.5 p-[0.4375rem] @max-[46rem]:justify-center max-lg:justify-center max-lg:p-0 lg:rounded-3xl lg:border lg:border-[var(--line)] lg:bg-[var(--surface)]">
        {cenas}
        {aparelhos}
      </div>
    </div>
  );
}
