import { useCallback, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { ArrowRight } from 'lucide-react';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { AvisoDoBloqueio, type BloqueioDoCorte } from './CenasETransicao';

/**
 * Um monitor do console: o papel e a cena em cima, a imagem embaixo. O
 * rótulo fica fora da imagem, como numa mesa: dentro dela só vai o que iria
 * ao ar. Antes o preview trazia selos "PRÉVIA", "AO VIVO" e "PUSH TO LIVE"
 * desenhados sobre o vídeo.
 */
export function Monitor({
  papel,
  cena,
  aoVivo = false,
  children,
  className = '',
  monitorRef,
}: {
  papel: 'programa' | 'preview';
  cena: string;
  /** O programa está indo aos canais: a palavra do ar no rótulo, no carmim que é só dele. */
  aoVivo?: boolean;
  children: ReactNode;
  className?: string;
  monitorRef?: Ref<HTMLElement>;
}) {
  const nome = papel === 'programa' ? 'Programa' : 'Preview';
  return (
    <section ref={monitorRef} aria-label={`${nome}: ${cena}${aoVivo ? ', ao vivo' : ''}`} className={`flex min-w-0 flex-col ${className}`}>
      <div className="mb-2 flex h-4 min-w-0 items-baseline gap-2">
        <h2 className="shrink-0 text-xs font-medium leading-4 text-[var(--ink-hi)]">{nome}</h2>
        {aoVivo && <span className="shrink-0 text-xs font-medium leading-4 text-[var(--color-sig-lift)]">Ao vivo</span>}
        <span className="truncate text-xs leading-4 text-[var(--ink-lo)]">{cena}</span>
      </div>
      {children}
    </section>
  );
}

/**
 * O que o próximo corte leva do preview ao programa. É o lugar que o console
 * aprovado dava à telemetria (taxa, bitrate, RTT, perda): sem transmissão,
 * esses números não existem, e o que o operador precisa saber antes de
 * cortar é o que vai mudar. Um painel regrado, como o da telemetria.
 *
 * O rótulo fica fora, como o dos monitores, e a caixa tem a altura do que
 * lista; rola só se passar da altura do preview. Corte e Fusão moram aqui
 * embaixo (`transicao`): esta caixa diz o que elas levam.
 */
export function ProximoCorte({
  mudancas,
  bloqueio = null,
  onJuntar,
  transicao,
}: {
  mudancas: string[];
  bloqueio?: BloqueioDoCorte | null;
  /** Com os dois monitores fixos: volta a juntá-los quando o preview fica igual ao programa. */
  onJuntar?: () => void;
  transicao?: ReactNode;
}) {
  return (
    <section aria-labelledby="estudio-proximo-corte" className="flex min-h-0 min-w-0 flex-col">
      <h2 id="estudio-proximo-corte" className="mb-2 h-4 shrink-0 text-xs font-medium leading-4 text-[var(--ink-hi)]">
        No próximo corte
      </h2>
      {/* A caixa acompanha a mesa soft-modern: canto generoso e fundo em
          --panel, sem contorno — a separação é tonal, como nos painéis. */}
      <div className="min-h-0 overflow-y-auto rounded-2xl bg-[var(--panel)]">
        {/* O corte travado diz por quê aqui: é para cá que o olho vai antes de cortar */}
        {bloqueio && mudancas.length > 0 && (
          <AvisoDoBloqueio bloqueio={bloqueio} className="border-b border-[var(--line)] px-4 py-3" />
        )}
        {mudancas.length === 0 ? (
          <div className="px-4 py-3">
            <p className="text-pretty text-xs text-[var(--ink-lo)]">Nada muda: o preview está igual ao programa.</p>
            {onJuntar && (
              <AcaoDeTexto tamanho="xs" sublinhada onClick={onJuntar} className="mt-1 min-h-8">
                Voltar ao corte direto, sem o preview
              </AcaoDeTexto>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {mudancas.map((mudanca) => (
              <li key={mudanca} className="flex items-start gap-2 px-4 py-2.5 text-sm text-[var(--ink)]">
                <ArrowRight size={14} aria-hidden="true" className="mt-1 shrink-0 text-[var(--ink-lo)]" />
                <span className="min-w-0">{mudanca}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* Corte e Fusão moram aqui: esta caixa diz o que elas levam ao programa */}
      {transicao && <div className="mt-3 shrink-0 compacto:mt-2">{transicao}</div>}
    </section>
  );
}

// Medidas da mesa: o rótulo de cada monitor (16px + 8px) e o vão entre as linhas
const ROTULO = 24;
const VAO = 16;
const VAO_COMPACTO = 10;
/** A fileira de cenas antes da primeira medida (48px), e a largura em que ela cabe numa linha só. */
const CENAS = 48;
const LARGURA_DAS_CENAS = 512;
/** A faixa mínima reservada no pé da coluna para o dock flutuante (100px com as palavras sob os ícones, + o respiro). */
const FLUTUANTE = 116;
/** O respiro entre o dock e o que fica acima dele, somado à altura medida do dock. */
const RESPIRO_DO_DOCK = 16;
/** A menor largura do painel do próximo corte, ao lado do preview, e a menor altura dele, embaixo do preview. */
const PAINEL_MINIMO = 224;
const PAINEL_ALTURA_MINIMA = 150;
/** A coluna do preview com o próximo corte, quando ela vai ao lado do programa (só no compacto). */
const LADO = { minimo: 240, maximo: 400 };
/** No empilhado do celular e do zoom: a barra, o aviso do ensaio, o rótulo e o dock, com os respiros. */
const ENTRE_A_BARRA_E_O_DOCK = 220;
/** A parte da altura das imagens que fica com o programa. */
const PARTE_DO_PROGRAMA = 0.6;
/**
 * O console compacto: janelas baixas, como as de um notebook. A barra, o dock,
 * a faixa da sala e a linha da situação encolhem, e a altura vai para a
 * imagem. É a mesma consulta da variante `compacto:` do index.css.
 */
const COMPACTO = '(min-width: 640px) and (max-height: 920px)';
/** O anel da moldura do monitor (`.pw-frame`), de cada lado do palco em 16:9. */
const ANEL = 2;

// A moldura é o palco em 16:9 mais o anel. Com 16:9 puro no lugar do monitor,
// a moldura passava 4px e o anel da direita e o de baixo saíam cortados.
const alturaDaMoldura = (largura: number) => ((largura - 2 * ANEL) * 9) / 16 + 2 * ANEL;
const larguraDaMoldura = (altura: number) => ((altura - 2 * ANEL) * 16) / 9 + 2 * ANEL;

interface Medidas {
  desktop: boolean;
  unico: boolean;
  /** O preview e o próximo corte ao lado do programa, e não embaixo. */
  lateral: boolean;
  vao: number;
  /** O programa, e a largura de tudo (as cenas e o preview podem precisar de mais do que ele). */
  largura: number;
  larguraTotal: number;
  alturaDoPrograma: number;
  larguraDoPreview: number;
  alturaDoPreview: number;
  /** A coluna lateral inteira, ou a caixa do próximo corte ao lado do preview. */
  larguraDoLado: number;
  alturaDoLado: number;
}

/** A altura real de um elemento, medida de novo a cada mudança. */
function useAltura(inicial: number) {
  const [altura, setAltura] = useState(inicial);
  const observador = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observador.current?.disconnect();
    observador.current = null;
    if (!el) return;
    const medir = () => setAltura(Math.ceil(el.getBoundingClientRect().height));
    observador.current = new ResizeObserver(medir);
    observador.current.observe(el);
    medir();
  }, []);
  return [altura, ref] as const;
}

/**
 * O tamanho de cada monitor na coluna do desktop (W × H úteis). A imagem fica
 * com tudo o que o rótulo, as cenas e o dock não usam.
 */
function medirAMesa({ W, H, unico, compacto, cenas, dock }: { W: number; H: number; unico: boolean; compacto: boolean; cenas: number; dock: number }): Medidas {
  const vao = compacto ? VAO_COMPACTO : VAO;
  // No compacto o dock é uma barra baixa: a faixa é a altura dele, sem o respiro de quem flutua
  const faixa = compacto ? dock : Math.max(FLUTUANTE, dock + RESPIRO_DO_DOCK);
  const base = { desktop: true, unico, vao };
  const alturaSozinho = H - ROTULO - 2 * vao - cenas - faixa;
  const larguraSozinho = Math.max(0, larguraDaMoldura(alturaSozinho));
  if (unico) {
    const largura = Math.min(W, larguraSozinho);
    return { ...base, lateral: false, largura, larguraTotal: Math.max(largura, Math.min(W, LARGURA_DAS_CENAS)), alturaDoPrograma: alturaDaMoldura(largura), larguraDoPreview: 0, alturaDoPreview: 0, larguraDoLado: 0, alturaDoLado: 0 };
  }
  // Empilhado: os dois rótulos, os três vãos, a fileira de cenas e a faixa do dock saem da altura útil
  const alturaDasImagens = alturaSozinho - ROTULO - vao;
  const largura = Math.max(0, Math.min(W, larguraDaMoldura(alturaDasImagens * PARTE_DO_PROGRAMA)));
  // Ao lado: o programa fica com a altura toda, e o preview com o que sobra da largura
  if (compacto) {
    const lado = Math.min(LADO.maximo, Math.max(LADO.minimo, W - vao - Math.max(larguraSozinho, LARGURA_DAS_CENAS)));
    const larguraDaColuna = W - vao - lado;
    const larguraAoLado = Math.min(larguraSozinho, larguraDaColuna);
    // Só quando as cenas cabem numa linha sob o programa: com duas, a altura
    // mudaria com o arranjo, e o arranjo com a altura, sem parar
    if (larguraAoLado > largura && larguraDaColuna >= LARGURA_DAS_CENAS) {
      const alturaDoPrograma = alturaDaMoldura(larguraAoLado);
      const alturaDoLado = ROTULO + alturaDoPrograma + vao + cenas;
      const larguraDoPreview = Math.max(0, Math.min(lado, larguraDaMoldura(alturaDoLado - ROTULO - vao - PAINEL_ALTURA_MINIMA)));
      return { ...base, lateral: true, largura: larguraAoLado, larguraTotal: Math.max(larguraAoLado, LARGURA_DAS_CENAS) + vao + lado, alturaDoPrograma, larguraDoPreview, alturaDoPreview: alturaDaMoldura(larguraDoPreview), larguraDoLado: lado, alturaDoLado };
    }
  }
  const alturaDoPrograma = alturaDaMoldura(largura);
  const previewInteiro = larguraDaMoldura(alturaDasImagens - alturaDoPrograma);
  // A fileira de baixo pode ser mais larga do que o programa: presa a ele, o preview virava um selo
  const larguraTotal = Math.min(W, Math.max(largura, LARGURA_DAS_CENAS, previewInteiro + vao + PAINEL_MINIMO));
  const larguraDoPreview = Math.max(0, Math.min(previewInteiro, larguraTotal - PAINEL_MINIMO - vao));
  const alturaDoPreview = alturaDaMoldura(larguraDoPreview);
  return { ...base, lateral: false, largura, larguraTotal, alturaDoPrograma, larguraDoPreview, alturaDoPreview, larguraDoLado: larguraTotal - larguraDoPreview - vao, alturaDoLado: ROTULO + alturaDoPreview };
}

/**
 * A mesa de monitores, na geometria das referências: o programa com a
 * fileira de cenas logo abaixo e, no pé da coluna, a bandeja da captura
 * FLUTUANDO — uma pílula centrada, descolada da borda, numa faixa reservada
 * para ela nunca cobrir a imagem. Nas janelas baixas (o compacto) a pílula é
 * uma barra fina, e na mesa de corte o preview vai para o lado do programa
 * quando isso o deixa maior. No desktop a mesa mede a própria coluna e
 * dimensiona o programa pela altura que sobra; no celular tudo empilha e a
 * pílula gruda no pé da rolagem (sticky). O lugar de cada monitor é a
 * moldura inteira, o palco em 16:9 mais o anel de 2px.
 *
 * `unico` é o modo direto (o padrão): só o programa — clicar numa cena já o
 * troca. Sem ele, a mesa de corte: o preview com o próximo corte ao lado. O
 * programa fica no mesmo lugar da árvore nos dois modos: trocar de modo não
 * remonta o canvas.
 */
export function MesaDeMonitores({
  cenaDoPrograma,
  programaAoVivo = false,
  cenaDoPreview,
  programa,
  preview,
  proximoCorte,
  controles,
  cenas,
  refDoPreview,
  unico,
}: {
  cenaDoPrograma: string;
  programaAoVivo?: boolean;
  cenaDoPreview: string;
  programa: ReactNode;
  preview: ReactNode;
  proximoCorte: ReactNode;
  /** A bandeja da captura (mic, câmera, tela, guias, gravar…): a pílula flutuante do pé da coluna. */
  controles: ReactNode;
  /** Os ícones das cenas, na largura do programa. */
  cenas: ReactNode;
  /** O monitor que "Ver preview" (celular) mostra: o preview ou, no modo direto, o programa. */
  refDoPreview?: Ref<HTMLElement>;
  unico: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [medidas, setMedidas] = useState<Medidas | null>(null);
  // O dock e as cenas quebram em duas fileiras numa coluna estreita: medidos,
  // e não supostos, nenhum dos dois cobre o outro nem a imagem
  const [alturaDoDock, medirODock] = useAltura(FLUTUANTE - RESPIRO_DO_DOCK);
  const [alturaDasCenas, medirAsCenas] = useAltura(CENAS);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const compacto = window.matchMedia(COMPACTO);
    const calcular = () => {
      const W = el.clientWidth;
      if (W === 0) return;
      let proximas: Medidas;
      if (!desktop.matches) {
        // Numa janela baixa (o zoom de 200% num notebook), a imagem inteira cabe entre a barra e o dock
        const teto = compacto.matches ? larguraDaMoldura(Math.max(160, window.innerHeight - ENTRE_A_BARRA_E_O_DOCK)) : W;
        const largura = Math.min(W, teto);
        const altura = alturaDaMoldura(largura);
        proximas = { desktop: false, unico, lateral: false, vao: VAO, largura, larguraTotal: W, alturaDoPrograma: altura, larguraDoPreview: largura, alturaDoPreview: altura, larguraDoLado: W, alturaDoLado: 0 };
      } else {
        const H = el.clientHeight;
        if (H === 0) return;
        proximas = medirAMesa({ W, H, unico, compacto: compacto.matches, cenas: alturaDasCenas, dock: alturaDoDock });
      }
      setMedidas((atuais) =>
        atuais && (Object.keys(proximas) as (keyof Medidas)[]).every((k) => (typeof proximas[k] === 'number' ? Math.abs(Number(atuais[k]) - Number(proximas[k])) < 0.5 : atuais[k] === proximas[k]))
          ? atuais
          : proximas,
      );
    };
    const observador = new ResizeObserver(calcular);
    observador.observe(el);
    desktop.addEventListener('change', calcular);
    compacto.addEventListener('change', calcular);
    window.addEventListener('resize', calcular);
    calcular();
    return () => {
      observador.disconnect();
      desktop.removeEventListener('change', calcular);
      compacto.removeEventListener('change', calcular);
      window.removeEventListener('resize', calcular);
    };
  }, [unico, alturaDoDock, alturaDasCenas]);

  return (
    <div ref={ref} className="relative lg:h-full">
      {medidas?.desktop ? (
        <>
          {/* A ordem na árvore é a mesma em todo arranjo: mudar a janela ou o modo não remonta o canvas */}
          <div
            className="mx-auto grid justify-center"
            style={{ width: medidas.larguraTotal, gap: medidas.vao, gridTemplateColumns: medidas.lateral ? `minmax(0, 1fr) ${medidas.larguraDoLado}px` : 'minmax(0, 1fr)' }}
          >
            <div className="mx-auto" style={{ width: medidas.largura }}>
              <Monitor papel="programa" cena={cenaDoPrograma} aoVivo={programaAoVivo}>
                <div className="relative" style={{ height: medidas.alturaDoPrograma }}>
                  {programa}
                </div>
              </Monitor>
            </div>
            <div ref={medirAsCenas} className="min-w-0 self-start">
              {cenas}
            </div>
            {!unico && (
              <div
                className={`flex min-w-0 ${medidas.lateral ? 'col-start-2 row-span-2 row-start-1 flex-col' : ''}`}
                style={{ gap: medidas.vao, height: medidas.lateral ? medidas.alturaDoLado : undefined }}
              >
                <Monitor papel="preview" cena={cenaDoPreview} className="shrink-0">
                  <div className="relative" style={{ width: medidas.larguraDoPreview, height: medidas.alturaDoPreview }}>
                    {preview}
                  </div>
                </Monitor>
                <div className="flex min-h-0 min-w-0 flex-1 flex-col" style={{ maxHeight: medidas.lateral ? undefined : medidas.alturaDoLado }}>
                  {proximoCorte}
                </div>
              </div>
            )}
          </div>
          {/* O dock fica na faixa reservada: flutua nas janelas altas, e no compacto é uma barra baixa, com o lugar dela */}
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center compacto:bottom-0">
            <div ref={medirODock} className="pointer-events-auto max-w-full">
              {controles}
            </div>
          </div>
        </>
      ) : (
        // Até a primeira medida, 16:9 puro; depois, a moldura inteira
        <div className="flex flex-col gap-4">
          <Monitor papel="programa" cena={cenaDoPrograma} aoVivo={programaAoVivo} monitorRef={unico ? refDoPreview : undefined}>
            <div
              className={`relative mx-auto max-w-full ${medidas ? '' : 'aspect-video w-full'}`}
              style={medidas ? { width: medidas.largura, height: medidas.alturaDoPrograma } : undefined}
            >
              {programa}
            </div>
          </Monitor>
          {cenas}
          {!unico && (
            <>
              <Monitor papel="preview" cena={cenaDoPreview} monitorRef={refDoPreview}>
                <div
                  className={`relative mx-auto max-w-full ${medidas ? '' : 'aspect-video w-full'}`}
                  style={medidas ? { width: medidas.larguraDoPreview, height: medidas.alturaDoPreview } : undefined}
                >
                  {preview}
                </div>
              </Monitor>
              {proximoCorte}
            </>
          )}
          {/* No celular a pílula gruda no pé da rolagem, flutuando sobre o caminho já rolado */}
          <div className="pointer-events-none sticky bottom-3 z-10 flex justify-center">
            <div className="pointer-events-auto w-full sm:w-auto sm:max-w-full">{controles}</div>
          </div>
        </div>
      )}
    </div>
  );
}
