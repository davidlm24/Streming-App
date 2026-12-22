import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { ArrowRight, Grid3x3 } from 'lucide-react';
import { useAltura } from '../lib/useAltura';
import { COMPACTO, MONITOR_GRANDE, TELA_LARGA } from '../lib/useConsulta';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { BotaoDeIcone } from './ui/BotaoDeIcone';
import { Button } from './ui/Button';
import { AvisoDoBloqueio, type BloqueioDoCorte } from './CenasETransicao';

/**
 * O que o estúdio tem a dizer agora, com o conserto ao lado: a live que caiu,
 * a internet fraca, quem chegou, o que dá para repor. Um de cada vez, na linha
 * do rótulo do programa, que já existe: aparecer ou sumir não mexe na imagem.
 */
export interface Recado {
  /** Muda com o assunto, e não com cada detalhe da frase. */
  id: string;
  sinal: '▲' | '✕' | '↺';
  tom: 'aviso' | 'erro' | 'neutro';
  /** A frase inteira: na faixa, à vista; na linha do rótulo, na dica. */
  frase: string;
  /** Cabe na linha do rótulo; sem ela, vale a frase. */
  curta?: string;
  acoes: { rotulo: string; onClick: () => void; discreta?: boolean }[];
}

const TOM_DO_RECADO: Record<Recado['tom'], { fundo: string; sinal: string }> = {
  aviso: { fundo: 'bg-[var(--aviso-fill)]', sinal: 'text-[var(--aviso)]' },
  erro: { fundo: 'bg-[var(--raise)]', sinal: 'text-[var(--sig-texto)]' },
  neutro: { fundo: 'bg-[var(--raise)]', sinal: 'text-[var(--ink-lo)]' },
};

/** O recado na linha do rótulo (computador): uma linha, com a frase inteira na dica. */
function RecadoNaLinha({ recado }: { recado: Recado }) {
  const tom = TOM_DO_RECADO[recado.tom];
  return (
    <div role="group" aria-label="Recado do estúdio" title={recado.frase} className={`flex h-7 min-w-0 items-center gap-2 rounded-lg pl-2.5 pr-1 text-sm text-[var(--ink-hi)] ${tom.fundo}`}>
      <span aria-hidden="true" className={`shrink-0 text-xs ${tom.sinal}`}>
        {recado.sinal}
      </span>
      <p className="min-w-0 truncate">
        {recado.curta ?? recado.frase}
        {recado.curta && <span className="sr-only">. {recado.frase}</span>}
      </p>
      {recado.acoes.map((a) => (
        <Button key={a.rotulo} variant={a.discreta ? 'quiet' : 'ghost'} size="sm" onClick={a.onClick} className="min-h-6 shrink-0 rounded-md px-2.5 py-0">
          {a.rotulo}
        </Button>
      ))}
    </div>
  );
}

/**
 * O recado numa faixa, com a frase inteira: abaixo de lg, presa sob a barra de
 * cima, fora do que rola (quem estava mexendo numa ferramenta não via que a
 * internet falhou); na mesa de corte de uma janela estreita, sob o programa.
 */
export function RecadoNaFaixa({ recado }: { recado: Recado }) {
  const tom = TOM_DO_RECADO[recado.tom];
  return (
    <div role="group" aria-label="Recado do estúdio" className={`flex shrink-0 flex-wrap items-center gap-x-3 px-3 py-1.5 text-sm text-[var(--ink-hi)] lg:rounded-xl ${tom.fundo}`}>
      <p className="min-w-0 flex-1 basis-60 text-pretty py-1.5">
        <span aria-hidden="true" className={`mr-1.5 text-xs ${tom.sinal}`}>
          {recado.sinal}
        </span>
        {recado.frase}
      </p>
      {recado.acoes.map((a) => (
        <Button key={a.rotulo} variant={a.discreta ? 'quiet' : 'ghost'} onClick={a.onClick} className="shrink-0 max-lg:min-h-11">
          {a.rotulo}
        </Button>
      ))}
    </div>
  );
}

/**
 * Um monitor do console: o papel e a cena em cima, a imagem embaixo. O
 * rótulo fica fora da imagem, como numa mesa: dentro dela só vai o que iria
 * ao ar.
 */
function Monitor({
  papel,
  cena,
  aoVivo = false,
  lateral,
  children,
  className = '',
  largura,
  monitorRef,
}: {
  papel: 'programa' | 'preview';
  cena: string;
  /** O programa está indo aos canais: dito no nome da região; à vista, quem diz é o "No ar" da barra. */
  aoVivo?: boolean;
  /** O que vai à direita na linha do rótulo: o recado e as guias. */
  lateral?: ReactNode;
  children: ReactNode;
  className?: string;
  largura?: number;
  monitorRef?: Ref<HTMLElement>;
}) {
  const nome = papel === 'programa' ? 'Programa' : 'Preview';
  return (
    <section
      ref={monitorRef}
      aria-label={`${nome}: ${cena}${aoVivo ? ', ao vivo' : ''}`}
      className={`relative min-w-0 max-w-full ${className}`}
      style={largura ? { width: largura } : undefined}
    >
      <div className={`h-8 min-w-0 items-center gap-2.5 text-sm max-lg:px-3 ${papel === 'programa' ? 'hidden lg:flex' : 'flex'}`}>
        <h2 className="shrink-0 font-semibold text-[var(--ink-hi)]">{nome}</h2>
        <span title={cena} className="min-w-0 truncate text-[var(--ink-lo)]">
          {cena}
        </span>
        {lateral && <div className="ml-auto flex min-w-0 shrink-[0.2] items-center gap-2">{lateral}</div>}
      </div>
      {children}
    </section>
  );
}

/** As guias de enquadramento: ajuda de quem opera, fora do vídeo. Moram junto da imagem que elas riscam. */
export function BotaoDasGuias({ ligadas, onAlternar }: { ligadas: boolean; onAlternar: () => void }) {
  return (
    <BotaoDeIcone
      rotulo="Guias de enquadramento"
      aria-pressed={ligadas}
      title={ligadas ? 'Esconder as guias de enquadramento' : 'Mostrar as guias de enquadramento (só você vê)'}
      onClick={onAlternar}
      tamanho="mini"
      className={`-mr-1 ${ligadas ? 'bg-[var(--sel)] outline outline-1 outline-[var(--sel-line)]' : ''}`}
    >
      <Grid3x3 size={18} aria-hidden="true" />
    </BotaoDeIcone>
  );
}

/**
 * O que o próximo corte leva do preview ao programa, sob o Corte e a Fusão:
 * antes de cortar, o que importa é o que vai mudar. Rola só se passar da
 * altura do programa.
 */
export function ProximoCorte({
  mudancas,
  bloqueio = null,
  onJuntar,
  transicao,
}: {
  mudancas: string[];
  bloqueio?: BloqueioDoCorte | null;
  /** Volta ao corte direto, com um monitor só. */
  onJuntar?: () => void;
  transicao?: ReactNode;
}) {
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-3 max-lg:px-3">
      {transicao && <div className="shrink-0">{transicao}</div>}
      <section aria-labelledby="estudio-proximo-corte" className="flex min-h-0 min-w-0 flex-col gap-1.5">
        <h2 id="estudio-proximo-corte" className="shrink-0 text-xs leading-4 text-[var(--ink-lo)]">
          No próximo corte
        </h2>
        <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
          {/* O corte travado diz por quê aqui: é para cá que o olho vai antes de cortar */}
          {bloqueio && mudancas.length > 0 && (
            <AvisoDoBloqueio bloqueio={bloqueio} className="rounded-xl border border-[var(--aviso-line)] bg-[var(--aviso-fill)] px-3 py-2.5" />
          )}
          {mudancas.length === 0 ? (
            <div>
              <p className="text-pretty text-xs text-[var(--ink)]">Nada muda: o preview está igual ao programa.</p>
              {onJuntar && (
                <AcaoDeTexto tamanho="xs" sublinhada onClick={onJuntar} className="mt-1 min-h-8">
                  Voltar ao corte direto, sem o preview
                </AcaoDeTexto>
              )}
            </div>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {mudancas.map((mudanca) => (
                <li key={mudanca} className="flex min-h-10 items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--ink-hi)]">
                  <ArrowRight size={14} aria-hidden="true" className="shrink-0 text-[var(--ink-lo)]" />
                  <span className="min-w-0">{mudanca}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

/** A linha do rótulo, com o recado e as guias. */
const ROTULO = 32;
/** O respiro entre a imagem e a barra: menor no notebook, onde cada linha conta. */
const VAO = { notebook: 10, monitor: 16 };
/** A barra com as cenas e os aparelhos, antes da primeira medida; e a largura em que tudo cabe folgado numa linha. */
const BARRA = 84;
const LARGURA_DA_BARRA = 868;
/** Mesa de corte: a coluna do preview, à esquerda do programa. */
const PREVIEW = { minimo: 176, maximo: 264, parte: 0.3 };
const ENTRE_OS_MONITORES = 16;
/** Sob o preview: o Corte e a Fusão, o título e três mudanças à vista. */
const SOB_O_PREVIEW = 250;
/** Com o programa mais estreito que isto, o recado não cabe na linha do rótulo. */
const PROGRAMA_ESTREITO = 480;
/** O anel da moldura do monitor (`.pw-frame`), de cada lado do palco em 16:9. */
const ANEL = 2;
/** No zoom de 200% de um notebook, o que fica acima da imagem: a barra de cima e um respiro. */
const ACIMA_DA_IMAGEM = 72;
/** E os aparelhos, presos no pé da janela. */
const APARELHOS_NO_PE = 88;

// A moldura é o palco em 16:9 mais o anel. Com 16:9 puro no lugar do monitor,
// a moldura passava 4px e o anel da direita e o de baixo saíam cortados.
const alturaDaMoldura = (largura: number) => ((largura - 2 * ANEL) * 9) / 16 + 2 * ANEL;
const larguraDaMoldura = (altura: number) => ((altura - 2 * ANEL) * 16) / 9 + 2 * ANEL;

interface Medidas {
  desktop: boolean;
  /** O programa, com a moldura. */
  largura: number;
  altura: number;
  /** A coluna do preview, na mesa de corte. */
  larguraDoPreview: number;
  alturaDoPreview: number;
  larguraDaBarra: number;
  vao: number;
}

/** O tamanho dos monitores na coluna do meio (W × H úteis): a imagem fica com tudo o que o rótulo e a barra não usam. */
export function medirAMesa({ W, H, unico, vao, barra }: { W: number; H: number; unico: boolean; vao: number; barra: number }): Medidas {
  const larguraDoPreview = unico ? 0 : Math.round(Math.min(PREVIEW.maximo, Math.max(PREVIEW.minimo, W * PREVIEW.parte)));
  const lado = unico ? 0 : larguraDoPreview + ENTRE_OS_MONITORES;
  const largura = Math.floor(Math.max(0, Math.min(W - lado, larguraDaMoldura(H - ROTULO - vao - barra))));
  const altura = alturaDaMoldura(largura);
  return {
    desktop: true,
    largura,
    altura,
    larguraDoPreview,
    // Fixa, e não "o que a lista pedir": as mudanças entram e saem sem mexer nas imagens. Numa
    // janela estreita o programa é baixo, e a coluna passa dele até onde a janela deixa
    alturaDoPreview: unico ? 0 : Math.floor(Math.min(H - vao - barra, Math.max(ROTULO + altura, ROTULO + alturaDaMoldura(larguraDoPreview) + SOB_O_PREVIEW))),
    // A barra acompanha a imagem, mas nunca fica mais estreita do que precisa: assim a altura dela não depende da imagem
    larguraDaBarra: Math.min(W, Math.max(largura + lado, LARGURA_DA_BARRA)),
    vao,
  };
}

/**
 * A mesa de monitores (estúdio v5): o programa no meio, com a linha do rótulo
 * em cima e UMA barra embaixo, que não sai do lugar quando os lados abrem ou
 * fecham. No computador a mesa mede a própria coluna e dá ao programa o maior
 * 16:9 que sobra. No celular tudo empilha.
 *
 * `unico` é o modo direto (o padrão): só o programa, e clicar numa cena já o
 * troca. Sem ele, a mesa de corte: o preview à esquerda, com o Corte e a
 * Fusão logo abaixo. A árvore é uma só em todo tamanho e nos dois modos:
 * mudar a janela ou o modo não remonta o canvas do programa.
 */
export function MesaDeMonitores({
  cenaDoPrograma,
  programaAoVivo = false,
  cenaDoPreview,
  programa,
  preview,
  proximoCorte,
  barra,
  recado,
  guias,
  refDoPreview,
  unico,
}: {
  cenaDoPrograma: string;
  programaAoVivo?: boolean;
  cenaDoPreview: string;
  programa: ReactNode;
  preview: ReactNode;
  proximoCorte: ReactNode;
  /** As cenas e os aparelhos. */
  barra: ReactNode;
  recado: Recado | null;
  guias: ReactNode;
  /** O monitor que "Ver o programa" (celular) mostra: o preview ou, no modo direto, o programa. */
  refDoPreview?: Ref<HTMLElement>;
  unico: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [medidas, setMedidas] = useState<Medidas | null>(null);
  const [alturaDaBarra, medirABarra] = useAltura(BARRA);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const desktop = window.matchMedia(TELA_LARGA);
    const compacto = window.matchMedia(COMPACTO);
    const grande = window.matchMedia(MONITOR_GRANDE);
    const calcular = () => {
      const W = el.clientWidth;
      if (W === 0) return;
      let proximas: Medidas;
      if (!desktop.matches) {
        // Numa janela baixa (o zoom de 200% num notebook), a imagem inteira cabe embaixo da barra de cima
        const teto = compacto.matches ? larguraDaMoldura(Math.max(160, window.innerHeight - ACIMA_DA_IMAGEM - APARELHOS_NO_PE)) : W;
        const largura = Math.floor(Math.min(W, teto));
        proximas = { desktop: false, largura, altura: alturaDaMoldura(largura), larguraDoPreview: largura, alturaDoPreview: 0, larguraDaBarra: W, vao: 0 };
      } else {
        const H = el.clientHeight;
        if (H === 0) return;
        proximas = medirAMesa({ W, H, unico, vao: grande.matches ? VAO.monitor : VAO.notebook, barra: alturaDaBarra });
      }
      setMedidas((atuais) => (atuais && (Object.keys(proximas) as (keyof Medidas)[]).every((k) => atuais[k] === proximas[k]) ? atuais : proximas));
    };
    const observador = new ResizeObserver(calcular);
    observador.observe(el);
    window.addEventListener('resize', calcular);
    calcular();
    return () => {
      observador.disconnect();
      window.removeEventListener('resize', calcular);
    };
  }, [unico, alturaDaBarra]);

  const desktop = medidas?.desktop ?? false;
  const estreito = desktop && !!medidas && medidas.largura < PROGRAMA_ESTREITO;

  return (
    <div ref={ref} className="flex flex-col lg:h-full">
      <div className="flex flex-col lg:min-h-0 lg:flex-1 lg:flex-row lg:items-center lg:justify-center">
        <div className="flex flex-col max-lg:gap-3 lg:flex-row lg:items-start lg:gap-4">
          {!unico && (
            // No celular o programa vem antes; no computador, o preview fica à esquerda, como numa mesa
            <div
              className="flex min-w-0 flex-col gap-2.5 max-lg:order-2"
              style={desktop && medidas ? { width: medidas.larguraDoPreview, height: medidas.alturaDoPreview } : undefined}
            >
              <Monitor papel="preview" cena={cenaDoPreview} monitorRef={refDoPreview} className="shrink-0">
                <div
                  className={`relative mx-auto max-w-full ${medidas ? '' : 'aspect-video w-full'}`}
                  style={medidas ? { width: medidas.larguraDoPreview, height: alturaDaMoldura(medidas.larguraDoPreview) } : undefined}
                >
                  {preview}
                </div>
              </Monitor>
              {proximoCorte}
            </div>
          )}
          <Monitor
            papel="programa"
            cena={cenaDoPrograma}
            aoVivo={programaAoVivo}
            monitorRef={unico ? refDoPreview : undefined}
            largura={desktop ? medidas?.largura : undefined}
            lateral={
              <>
                {recado && !estreito && <RecadoNaLinha recado={recado} />}
                {guias}
              </>
            }
          >
            {/* Até a primeira medida, 16:9 puro; depois, a moldura inteira */}
            <div
              className={`relative mx-auto max-w-full ${medidas ? '' : 'aspect-video w-full'}`}
              style={medidas ? { width: medidas.largura, height: medidas.altura } : undefined}
            >
              {programa}
            </div>
            {/* Fora do fluxo: aparecer ou sumir não mexe na imagem */}
            {recado && estreito && (
              <div className="absolute inset-x-0 top-full mt-2">
                <RecadoNaFaixa recado={recado} />
              </div>
            )}
          </Monitor>
        </div>
      </div>
      <div ref={medirABarra} className="mx-auto w-full shrink-0" style={desktop && medidas ? { width: medidas.larguraDaBarra, marginTop: medidas.vao } : undefined}>
        {barra}
      </div>
    </div>
  );
}
