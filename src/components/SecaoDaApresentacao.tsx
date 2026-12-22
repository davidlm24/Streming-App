import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MINIATURA, desenharPagina, fraseDaFalhaDoPdf, type ApresentacaoAberta } from '../lib/apresentacao';
import type { Apresentacao } from '../lib/useApresentacao';
import { useDestinoDoPalco, useModoDireto } from '../context/ModoDaMesa';
import { CartaoDoPalco, EnviarArquivo, EstadoNoPalco } from './PecasDoPainel';
import { BotaoDeIcone } from './ui/BotaoDeIcone';
import { Button } from './ui/Button';
import { ErroDeCampo } from './ui/ErroDeCampo';
import { Switch } from './ui/Switch';

/**
 * As miniaturas das páginas, desenhadas uma de cada vez e só quando chegam
 * perto da vista: um PDF de duzentas páginas não pode travar a live para
 * desenhar o que ninguém está olhando. Ficam na memória até o painel fechar.
 */
function useMiniaturas(aberta: ApresentacaoAberta) {
  const [urls, setUrls] = useState<ReadonlyMap<number, string>>(() => new Map());
  const estado = useRef({ fila: [] as number[], pedidas: new Set<number>(), andando: false, viva: true, prontas: [] as string[] });

  useEffect(() => {
    const e = estado.current;
    e.viva = true;
    return () => {
      e.viva = false;
      e.prontas.forEach((url) => URL.revokeObjectURL(url));
      e.prontas = [];
      e.fila = [];
      // A remontagem do StrictMode pede tudo de novo
      e.pedidas.clear();
    };
  }, []);

  const andar = async () => {
    const e = estado.current;
    if (e.andando) return;
    e.andando = true;
    while (e.viva && e.fila.length > 0) {
      const n = e.fila.shift() as number;
      try {
        const url = await desenharPagina(aberta.documento, n, MINIATURA);
        if (!e.viva) {
          URL.revokeObjectURL(url);
          break;
        }
        e.prontas.push(url);
        setUrls((atuais) => new Map(atuais).set(n, url));
      } catch {
        // Sem miniatura, o número da página continua ali, e o clique funciona igual
      }
    }
    e.andando = false;
  };
  const pedir = (n: number) => {
    const e = estado.current;
    if (e.pedidas.has(n)) return;
    e.pedidas.add(n);
    e.fila.push(n);
    void andar();
  };
  return { urls, pedir };
}

/** As páginas em miniatura: a do palco com o contorno, e um clique vai a qualquer uma. */
function GradeDePaginas({ aberta, pagina, onIr }: { aberta: ApresentacaoAberta; pagina: number; onIr: (n: number) => void }) {
  const { urls, pedir } = useMiniaturas(aberta);
  const lista = useRef<HTMLOListElement>(null);
  const pedirRef = useRef(pedir);
  pedirRef.current = pedir;

  useEffect(() => {
    const ol = lista.current;
    if (!ol) return;
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) pedirRef.current(Number((e.target as HTMLElement).dataset.pagina));
      },
      { root: ol, rootMargin: '200px' },
    );
    ol.querySelectorAll('li').forEach((li) => observador.observe(li));
    return () => observador.disconnect();
  }, [aberta.id]);

  // A página do palco fica à vista na grade. Só a grade rola: `scrollIntoView`
  // rolaria também a tela inteira do celular, a cada virada
  useLayoutEffect(() => {
    const ol = lista.current;
    const li = ol?.querySelector<HTMLElement>(`[data-pagina="${pagina}"]`);
    if (!ol || !li) return;
    // A grade é `relative`: o offsetTop do item já é medido a partir dela
    const topo = li.offsetTop;
    if (topo < ol.scrollTop) ol.scrollTop = topo - 8;
    else if (topo + li.offsetHeight > ol.scrollTop + ol.clientHeight) ol.scrollTop = topo + li.offsetHeight - ol.clientHeight + 8;
  }, [pagina]);

  return (
    <ol ref={lista} aria-label="Páginas" className="relative grid max-h-80 min-h-0 grid-cols-2 content-start gap-2.5 overflow-y-auto p-0.5 lg:max-h-none lg:flex-1">
      {Array.from({ length: aberta.paginas }, (_, i) => i + 1).map((n) => {
        const atual = n === pagina;
        const url = urls.get(n);
        return (
          <li key={n} data-pagina={n}>
            <Button
              variant="quiet"
              aria-current={atual ? 'page' : undefined}
              aria-label={`Slide ${n}`}
              onClick={() => onIr(n)}
              className="h-auto min-h-0 w-full flex-col items-start gap-1 rounded-lg p-0 text-xs"
            >
              <span
                className={`block aspect-video w-full overflow-hidden rounded-md bg-[var(--stage)] ${
                  atual ? 'outline-2 outline-[var(--sel-line)]' : 'outline outline-1 outline-[var(--line)]'
                }`}
              >
                {url && <img src={url} alt="" className="h-full w-full object-contain" />}
              </span>
              <span className={`tabular-nums ${atual ? 'text-[var(--ink-hi)]' : 'text-[var(--ink-lo)]'}`}>{n}</span>
            </Button>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Os slides: um PDF aberto neste navegador. Ele entra no lugar da tela, como
 * um clipe, e vai ao programa no corte. Virar a página é da fonte, como rolar
 * a tela compartilhada: vale na hora nos dois monitores.
 *
 * O que se usa ao vivo vem primeiro: mostrar, virar, pular para uma página. No
 * programa o PDF não fecha nem troca: o palco ficaria sem a página no ar. Pelo
 * mesmo motivo, ele não entra no palco enquanto o que o substitui está abrindo.
 *
 * Abrir e fechar trocam o que está no painel, e o controle que tinha o foco
 * sai com ele: o foco vai ao interruptor depois de abrir e de volta ao campo
 * do arquivo depois de fechar (ou de uma falha), em vez de cair no <body>.
 * "Anterior" e "Próximo" ficam focáveis nas pontas, pelo mesmo motivo.
 */
export function SecaoDaApresentacao({
  apresentacao,
  noPreview,
  noPrograma,
  onPreview,
}: {
  apresentacao: Apresentacao;
  noPreview: boolean;
  noPrograma: boolean;
  onPreview: (entra: boolean) => void;
}) {
  const destino = useDestinoDoPalco();
  const direto = useModoDireto();
  const { aberta, pagina, abrindo, falha } = apresentacao;
  const campo = useRef<HTMLInputElement>(null);
  const mostrar = useRef<HTMLDivElement>(null);
  // Quem pediu a troca: abrir (o foco vai aonde o resultado deixar) ou fechar
  const focarDepois = useRef<'abrir' | 'fechar' | null>(null);

  useEffect(() => {
    if (!focarDepois.current || abrindo) return;
    if (aberta && focarDepois.current === 'abrir') mostrar.current?.querySelector<HTMLElement>('[role="switch"]')?.focus();
    else if (!aberta) campo.current?.focus();
    focarDepois.current = null;
  }, [aberta, abrindo]);

  const abrir = (arquivo: File) => {
    focarDepois.current = 'abrir';
    void apresentacao.abrir(arquivo);
  };

  // A falha é anunciada: ela chega depois da escolha do arquivo, sem o foco ir até ela
  const aviso = <div aria-live="polite">{falha && <ErroDeCampo id="erro-da-apresentacao">{fraseDaFalhaDoPdf(falha)}</ErroDeCampo>}</div>;

  if (!aberta) {
    return (
      <div className="flex flex-col gap-3 px-3 pb-4">
        <EnviarArquivo
          rotulo={abrindo ? 'Abrindo o PDF…' : 'Abrir um PDF do computador'}
          aceita="application/pdf,.pdf"
          progresso={undefined}
          ocupado={abrindo}
          refDoCampo={campo}
          onArquivo={abrir}
        />
        {aviso}
        <p className="px-1 text-pretty text-xs text-[var(--ink-lo)]">
          Os slides aparecem no lugar da tela compartilhada. O arquivo abre só neste navegador: não vai para a sua conta, e fecha com o estúdio.
        </p>
      </div>
    );
  }

  const primeira = pagina <= 1;
  const ultima = pagina >= aberta.paginas;
  const noPalco = noPrograma || noPreview;

  return (
    <div className="flex flex-col gap-3 px-3 pb-3 lg:h-0 lg:min-h-96 lg:flex-1">
      <div ref={mostrar} className="shrink-0">
        <CartaoDoPalco
          titulo={aberta.nome}
          detalhe={direto ? 'No lugar da tela' : undefined}
          estado={direto ? undefined : <EstadoNoPalco noPrograma={noPrograma} noPreview={noPreview} />}
          interruptor={<Switch rotulo={`Mostrar os slides no ${destino}`} checked={noPreview} ocupado={abrindo} onChange={onPreview} />}
        />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <BotaoDeIcone
          rotulo="Slide anterior"
          aria-disabled={primeira || undefined}
          onClick={() => !primeira && apresentacao.irPara(pagina - 1)}
          className="bg-[var(--tecla)] hover:bg-[var(--tecla-2)] aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </BotaoDeIcone>
        <p aria-live="polite" className="flex-1 text-center text-sm tabular-nums text-[var(--ink-lo)]">
          <span className="font-semibold text-[var(--ink-hi)]">Slide {pagina}</span> de {aberta.paginas}
        </p>
        <BotaoDeIcone
          rotulo="Próximo slide"
          aria-disabled={ultima || undefined}
          onClick={() => !ultima && apresentacao.irPara(pagina + 1)}
          className="bg-[var(--tecla)] hover:bg-[var(--tecla-2)] aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </BotaoDeIcone>
      </div>

      <GradeDePaginas key={aberta.id} aberta={aberta} pagina={pagina} onIr={apresentacao.irPara} />

      {aviso}
      <div className="flex shrink-0 items-center gap-2">
        {noPalco ? (
          <p className="text-pretty text-xs text-[var(--ink-lo)]">{direto ? 'Para trocar ou fechar o PDF, desligue-o acima.' : 'Para trocar ou fechar o PDF, tire-o do preview e do programa.'}</p>
        ) : (
          <>
            <label className={`envio btn btn--ghost btn--sm flex-1 max-lg:min-h-11 ${abrindo ? 'cursor-progress opacity-60' : ''}`}>
              {abrindo ? 'Abrindo…' : 'Trocar o PDF'}
              <input
                ref={campo}
                type="file"
                accept="application/pdf,.pdf"
                disabled={abrindo}
                className="sr-only"
                onChange={(e) => {
                  const arquivo = e.target.files?.[0];
                  if (arquivo) abrir(arquivo);
                  e.target.value = '';
                }}
              />
            </label>
            <Button
              variant="quiet"
              size="sm"
              className="max-lg:min-h-11"
              onClick={() => {
                focarDepois.current = 'fechar';
                apresentacao.fechar();
              }}
            >
              Fechar
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
