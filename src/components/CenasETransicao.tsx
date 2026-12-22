import { CircleAlert } from 'lucide-react';
import { CENA_INICIAL, mostraPessoas, precisaDaTela, type Cena } from '../lib/cenas';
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
        <CircleAlert size={14} aria-hidden="true" className="mt-px shrink-0" />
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

// A tecla de transição é um objeto próprio, não um botão fantasma qualquer:
// elevada pela sombra, com a borda que acende no aperto e a duração dentro
// dela. O contorno pesado saiu; o volume agora é luz, não traço.
const TECLA =
  'min-h-14 compacto:min-h-11 compacto:py-0.5 flex-col gap-0.5 border-transparent bg-[var(--raise)] text-[var(--ink-hi)] shadow-[var(--shadow-raise)] hover:border-[var(--line-ctl)] active:border-[var(--ink-lo)] active:bg-[var(--panel)]';

/** Corte e Fusão: levam o preview ao programa. Moram na caixa do próximo corte, que diz o que elas levam. */
export function BotoesDeTransicao({
  temMudanca,
  cortando,
  bloqueio = null,
  onCortar,
  compacto = false,
}: {
  temMudanca: boolean;
  cortando: boolean;
  /** A cena do preview não tem o que mostrar: as teclas apagam (o aviso visível fica na caixa do próximo corte). */
  bloqueio?: BloqueioDoCorte | null;
  onCortar: (transicao: Transicao) => void;
  /** Lado a lado é o normal; `compacto` empilha (não usado hoje; fica para colunas estreitas). */
  compacto?: boolean;
}) {
  const parado = !temMudanca || cortando || bloqueio !== null;
  return (
    <div>
      <div className={`grid gap-2 ${compacto ? 'grid-cols-1' : 'grid-cols-2'}`}>
        <Button variant="ghost" onClick={() => onCortar('corte')} disabled={parado} className={TECLA}>
          <span>Corte</span>
          <span className="font-mono text-xs font-normal tabular-nums text-[var(--ink-lo)]">0&nbsp;ms</span>
        </Button>
        <Button variant="ghost" onClick={() => onCortar('fusao')} disabled={parado} className={TECLA}>
          <span>Fusão</span>
          <span className="font-mono text-xs font-normal tabular-nums text-[var(--ink-lo)]">{DURACAO_DA_FUSAO}&nbsp;ms</span>
        </Button>
      </div>
      {/* O motivo visível mora na caixa logo acima (ProximoCorte); aqui vai só ao leitor de tela */}
      {bloqueio && temMudanca && <p className="sr-only">{bloqueio.motivo}</p>}
    </div>
  );
}

// ── Os ícones das cenas ──────────────────────────────────────────────────────
// Cada cena é só a PARTIÇÃO do palco, como no seletor de layouts das
// referências: uma caixa por região, sem glifo dentro. A região sólida é
// gente; a vazada é a tela. O nome inteiro e o estado ficam no nome
// acessível e no title.

/** Uma região de gente: caixa sólida. */
const Cheia = ({ x, y, w, h, r = 2 }: { x: number; y: number; w: number; h: number; r?: number }) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill="currentColor" />
);

/** Uma região de tela: caixa vazada. */
const Vazada = ({ x, y, w, h, r = 2 }: { x: number; y: number; w: number; h: number; r?: number }) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke="currentColor" strokeWidth="1.5" />
);

/** O diagrama de uma cena, pelo id dela. Com convidados no palco, a da câmera mostra todos em caixas iguais. */
export function IconeDaCena({ id, comConvidados = false }: { id: string; comConvidados?: boolean }) {
  const desenho = (() => {
    switch (comConvidados && id === CENA_INICIAL.id ? 'todos' : id) {
      case 'cena-camera':
        return <Cheia x={1} y={1} w={34} h={18} r={3} />;
      case 'cena-tela':
        return <Vazada x={1.75} y={1.75} w={32.5} h={16.5} r={3} />;
      case 'cena-tela-e-camera':
        return (
          <>
            <Vazada x={1.75} y={1.75} w={32.5} h={16.5} r={3} />
            <Cheia x={22} y={10.5} w={10} h={6} r={1.5} />
          </>
        );
      case 'cena-lado-a-lado':
        return (
          <>
            <Vazada x={1.75} y={1.75} w={22.5} h={16.5} r={2.5} />
            <Cheia x={27} y={6.5} w={8} h={7} r={1.5} />
          </>
        );
      case 'cena-metades':
        return (
          <>
            <Cheia x={1} y={5} w={16} h={10} r={2} />
            <Vazada x={19.75} y={5.75} w={14.5} h={8.5} r={2} />
          </>
        );
      case 'cena-camera-em-destaque':
        return (
          <>
            <Cheia x={1} y={1} w={24} h={18} r={2.5} />
            <Vazada x={27.75} y={7.25} w={6.5} h={5.5} r={1.5} />
          </>
        );
      case 'todos':
        return (
          <>
            <Cheia x={1} y={1} w={16} h={8.5} r={1.5} />
            <Cheia x={19} y={1} w={16} h={8.5} r={1.5} />
            <Cheia x={1} y={10.5} w={16} h={8.5} r={1.5} />
            <Cheia x={19} y={10.5} w={16} h={8.5} r={1.5} />
          </>
        );
      default:
        return <Vazada x={1.75} y={1.75} w={32.5} h={16.5} r={3} />;
    }
  })();
  return (
    <svg viewBox="0 0 36 20" width="36" height="20" aria-hidden="true" focusable="false">
      {desenho}
    </svg>
  );
}

interface IconesDeCenaProps {
  cenas: Cena[];
  idDoPrograma: string;
  idDoPreview: string;
  /** A tela está sendo compartilhada (ou um clipe/PDF no lugar dela): sem ela, as cenas com tela avisam no title. */
  temTela: boolean;
  /** Há convidados no palco: eles entram em toda cena com gente, e só com a voz na que mostra só a tela. */
  comConvidados: boolean;
  /** O programa está indo aos canais: o ponto da cena no programa fica no carmim do ar. */
  aoVivo: boolean;
  onEscolher: (cena: Cena) => void;
}

/**
 * As cenas como uma fileira de diagramas sob o programa. No modo direto (o
 * padrão) o clique já corta: a cena escolhida fica elevada E com o ponto. Na
 * mesa de corte, a elevada é a do preview e o ponto marca a do programa
 * (carmim só no ar, Regra do Ar). O nome curto fica à vista: seis diagramas
 * parecidos só se distinguiam no `title`, que não existe no toque, e um clique
 * já é público. O resto do estado vai em palavras no nome acessível.
 */
export function IconesDeCena({ cenas, idDoPrograma, idDoPreview, temTela, comConvidados, aoVivo, onEscolher }: IconesDeCenaProps) {
  const direto = useModoDireto();
  return (
    <section aria-label="Cenas">
      <ul className="flex flex-wrap items-center gap-1 max-sm:grid max-sm:grid-cols-3">
        {cenas.map((cena, i) => {
          const noPreview = cena.id === idDoPreview;
          const noPrograma = cena.id === idDoPrograma;
          const semTela = precisaDaTela(cena) && !temTela;
          const estado = [noPrograma && 'no programa', noPreview && !direto && 'no preview', semTela && 'sem tela compartilhada', comConvidados && (mostraPessoas(cena.fontes) ? 'com os convidados' : 'dos convidados, só a voz')]
            .filter(Boolean)
            .join(', ');
          return (
            <li key={cena.id}>
              <button
                type="button"
                onClick={() => onEscolher(cena)}
                aria-current={noPreview ? 'true' : undefined}
                aria-label={estado ? `${cena.nome} (${estado})` : cena.nome}
                aria-keyshortcuts={`Alt+${i + 1}`}
                title={`${estado ? `${cena.nome} · ${estado}` : cena.nome} (Alt + ${i + 1})`}
                className={`relative flex h-12 min-w-16 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-xl px-2 text-xs leading-4 max-sm:w-full transition-colors duration-150 cursor-pointer ${
                  noPreview
                    ? 'bg-[var(--sel)] text-[var(--sel-ink)] shadow-[var(--shadow-ctl)] ring-1 ring-[var(--sel-line)]'
                    : 'text-[var(--ink-lo)] hover:bg-[var(--panel)] hover:text-[var(--ink)]'
                }`}
              >
                {/* Só o diagrama apaga: o nome continua legível */}
                <span className={semTela ? 'opacity-60' : ''}>
                  <IconeDaCena id={cena.id} comConvidados={comConvidados} />
                </span>
                <span className={noPreview ? 'font-medium text-[var(--ink-hi)]' : ''}>{cena.curto}</span>
                {noPrograma && (
                  <span
                    aria-hidden="true"
                    className={`absolute right-1 top-1 h-1.5 w-1.5 rounded-full ${aoVivo ? 'bg-[var(--color-sig)]' : 'bg-[var(--ink-hi)]'}`}
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
