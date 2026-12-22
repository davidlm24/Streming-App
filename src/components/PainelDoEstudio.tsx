import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { ChevronLeft, ChevronsRight, Eye, Layers, ListChecks, MessageSquare, Presentation, Users } from 'lucide-react';
import { useAltura } from '../lib/useAltura';
import { BotaoDeIcone } from './ui/BotaoDeIcone';
import { Button } from './ui/Button';
import { useTabs } from './ui/Tabs';

/** As ferramentas e as páginas de dentro delas, pelo id: o estúdio e os atalhos falam nelas. */
export type Ferramenta =
  | 'preparar'
  | 'camera'
  | 'quadro'
  | 'audio'
  | 'ajuda'
  | 'convidados'
  | 'slides'
  | 'clipes'
  | 'roteiro'
  | 'graficos'
  | 'qr'
  | 'marca'
  | 'chat';

export type GrupoDeFerramentas = 'preparar' | 'pessoas' | 'apresentar' | 'personalizar' | 'conversa';

/**
 * As ferramentas em grupos de tarefa: o que se faz antes, o que se mostra,
 * como fica e o que se anota. As pessoas têm a coluna delas, à esquerda; só no
 * celular, onde não há coluna, elas são o segundo grupo. `ferramentas` com
 * mais de uma viram abas no alto do painel.
 */
const GRUPOS: {
  id: GrupoDeFerramentas;
  rotulo: string;
  descricao: string;
  Icone: typeof MessageSquare;
  ferramentas: { id: Ferramenta; rotulo: string }[];
}[] = [
  { id: 'preparar', rotulo: 'Preparar', descricao: 'O que está pronto, o que falta e os ajustes', Icone: ListChecks, ferramentas: [{ id: 'preparar', rotulo: 'Preparar' }] },
  { id: 'pessoas', rotulo: 'Pessoas', descricao: 'Convidar, e quem está no palco', Icone: Users, ferramentas: [{ id: 'convidados', rotulo: 'Pessoas' }] },
  {
    id: 'apresentar',
    rotulo: 'Apresentar',
    descricao: 'Slides em PDF, clipes de vídeo, roteiro e teleprompter',
    Icone: Presentation,
    ferramentas: [
      { id: 'slides', rotulo: 'Slides' },
      { id: 'clipes', rotulo: 'Clipes' },
      { id: 'roteiro', rotulo: 'Roteiro' },
    ],
  },
  {
    id: 'personalizar',
    rotulo: 'Personalizar',
    descricao: 'Banners, letreiro, cronômetro, a oferta e a marca',
    Icone: Layers,
    ferramentas: [
      { id: 'graficos', rotulo: 'Gráficos' },
      { id: 'qr', rotulo: 'Oferta' },
      { id: 'marca', rotulo: 'Marca' },
    ],
  },
  { id: 'conversa', rotulo: 'Conversa', descricao: 'As suas anotações, que só você vê', Icone: MessageSquare, ferramentas: [{ id: 'chat', rotulo: 'Conversa' }] },
];

/** As páginas que se abrem de dentro do Preparar, com o caminho de volta. */
const PAGINAS: Partial<Record<Ferramenta, string>> = {
  camera: 'Câmera',
  quadro: 'Fundo e enquadramento',
  audio: 'Microfone',
  ajuda: 'Ajuda e atalhos',
};

const grupoDa = (ferramenta: Ferramenta): GrupoDeFerramentas => GRUPOS.find((g) => g.ferramentas.some((f) => f.id === ferramenta))?.id ?? 'preparar';

// Preparar, e não a Conversa: o que o operador precisa ver ao entrar é o que falta
export const FERRAMENTA_INICIAL: Ferramenta = 'preparar';

/** A aba de um grupo, para devolver o foco a ela quando o painel fecha. */
const idDaAba = (grupo: GrupoDeFerramentas) => `estudio-grupos-aba-${grupo}`;

/**
 * A coluna da direita do console: o painel da ferramenta aberta e, na borda,
 * o trilho com os grupos. O painel tem um cabeçalho com o nome e o botão de
 * fechar; clicar de novo no grupo aberto também fecha, e o palco fica com a
 * largura. No celular o trilho vira uma fileira presa no alto, com os
 * aparelhos em cima: silenciar está sempre a um toque, em qualquer rolagem.
 */
export function PainelDoEstudio({
  ativa,
  onEscolher,
  largo,
  recolhido,
  onRecolher,
  onVerPrograma,
  rotuloVerPrograma,
  botaoVerProgramaRef,
  aparelhos,
  faltaAlgo,
  pessoasNaSala,
  alguemEspera,
  aparelhosNoPe,
  children,
}: {
  ativa: Ferramenta;
  onEscolher: (ferramenta: Ferramenta) => void;
  /** Telas largas (lg): o trilho na borda, e as pessoas na coluna delas. */
  largo: boolean;
  recolhido: boolean;
  onRecolher: () => void;
  onVerPrograma: () => void;
  /** 'Ver o programa' ou, na mesa de corte, 'Ver o preview'. */
  rotuloVerPrograma: string;
  botaoVerProgramaRef: Ref<HTMLButtonElement>;
  /** Os aparelhos, quando moram aqui (abaixo de lg). */
  aparelhos?: ReactNode;
  /** Algo impede uma boa live: o Preparar leva o sinal, com o painel aberto ou fechado. */
  faltaAlgo: boolean;
  /** Quantos convidados estão na sala, para a aba Pessoas do celular. */
  pessoasNaSala: number;
  /** Alguém chegou e quem opera ainda não viu: a aba Pessoas leva o sinal. */
  alguemEspera: boolean;
  /** Abaixo de lg, os aparelhos presos no pé da janela: quando a imagem ou a mesa de corte os empurrariam para fora. */
  aparelhosNoPe: boolean;
  children: ReactNode;
}) {
  const grupos = GRUPOS.filter((g) => !largo || g.id !== 'pessoas');
  const grupoAtivo = grupoDa(ativa);
  // A última ferramenta aberta em cada grupo: voltar a um grupo volta a ela
  const ultimaDoGrupo = useRef(new Map<GrupoDeFerramentas, Ferramenta>());
  if (!PAGINAS[ativa]) ultimaDoGrupo.current.set(grupoAtivo, ativa);
  const escolherGrupo = (grupo: GrupoDeFerramentas) =>
    onEscolher(ultimaDoGrupo.current.get(grupo) ?? GRUPOS.find((g) => g.id === grupo)?.ferramentas[0].id ?? FERRAMENTA_INICIAL);

  const abas = useTabs('estudio-grupos', grupos.map((g) => g.id), grupoAtivo, escolherGrupo, largo ? 'vertical' : 'horizontal');
  const grupo = GRUPOS.find((g) => g.id === grupoAtivo) ?? GRUPOS[0];
  const subabas = useTabs('estudio-ferramentas', grupo.ferramentas.map((f) => f.id), ativa, onEscolher, 'horizontal');
  const pagina = PAGINAS[ativa];
  const temAbas = grupo.ferramentas.length > 1 && !pagina;

  // Abrir uma página troca a linha clicada pela página, e voltar faz o
  // contrário: o foco ia embora com quem saiu. Vai ao "voltar" e, na volta, à
  // linha de onde se partiu. Só se ele caiu no <body>: quem abriu a página por
  // fora (o ladrilho "Sem câmera") fica onde está.
  const voltar = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const anterior = useRef(ativa);
  useLayoutEffect(() => {
    const deOnde = anterior.current;
    anterior.current = ativa;
    if (deOnde === ativa || document.activeElement !== document.body) return;
    if (pagina) voltar.current?.focus();
    else if (PAGINAS[deOnde]) painel.current?.querySelector<HTMLElement>(`[data-abre="${deOnde}"]`)?.focus();
  }, [ativa, pagina]);

  const [alturaDaFaixa, medirAFaixa] = useAltura(145);

  const recolher = () => {
    onRecolher();
    // O botão some com o painel: o foco fica na aba do grupo, e não no <body>
    requestAnimationFrame(() => document.getElementById(idDaAba(grupoAtivo))?.focus());
  };

  return (
    <div style={{ '--faixa': `${alturaDaFaixa}px` } as CSSProperties} className="flex flex-col lg:h-full lg:min-h-0 lg:flex-row">
      <div
        {...abas.panel(grupoAtivo)}
        ref={painel}
        className={`min-w-0 flex-1 bg-[var(--surface)] lg:overflow-y-auto lg:border-r lg:border-[var(--line)] ${recolhido ? 'lg:hidden' : 'lg:flex lg:flex-col'}`}
      >
        {/* No celular só o título fica preso, sob a faixa dos grupos: dele se vai ver o
            programa, de qualquer altura da ferramenta, e se volta ao mesmo lugar */}
        <div className="bg-[var(--surface)] max-lg:contents lg:sticky lg:top-0 lg:z-10">
          <div className="flex h-13 items-center gap-1 bg-[var(--surface)] pl-4 pr-3 max-lg:sticky max-lg:top-[var(--faixa)] max-lg:z-10">
            {pagina && (
              <BotaoDeIcone ref={voltar} tamanho="menor" rotulo="Voltar ao Preparar" onClick={() => onEscolher('preparar')} className="-ml-2">
                <ChevronLeft size={20} aria-hidden="true" />
              </BotaoDeIcone>
            )}
            <h2 className="min-w-0 truncate text-base font-semibold text-[var(--ink-hi)]">{pagina ?? grupo.rotulo}</h2>
            <span className="ml-auto flex shrink-0">
              <BotaoDeIcone rotulo="Fechar a ferramenta" tamanho="menor" onClick={recolher} className="text-[var(--ink)] max-lg:hidden">
                <ChevronsRight size={20} aria-hidden="true" />
              </BotaoDeIcone>
              <Button ref={botaoVerProgramaRef} variant="quiet" icon={<Eye size={16} aria-hidden="true" />} onClick={onVerPrograma} className="-mr-2 min-h-11 px-3 lg:hidden">
                {rotuloVerPrograma}
              </Button>
            </span>
          </div>
          {temAbas && (
            <div className="px-3 pb-3">
              <div {...subabas.tablist} aria-label={grupo.rotulo} className="flex gap-0.5 rounded-xl bg-[var(--well)] p-[3px]">
                {grupo.ferramentas.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    {...subabas.tab(f.id)}
                    onClick={() => onEscolher(f.id)}
                    className={`min-h-8 flex-1 rounded-lg border px-1 text-sm font-medium transition-colors duration-150 cursor-pointer max-lg:min-h-11 ${
                      f.id === ativa
                        ? 'border-[var(--sel-line)] bg-[var(--sel)] text-[var(--ink-hi)]'
                        : 'border-transparent text-[var(--ink-lo)] hover:text-[var(--ink-hi)]'
                    }`}
                  >
                    {f.rotulo}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        {/* Cresce até o pé da coluna, mas nunca encolhe: a conversa precisa de uma
            altura para rolar por dentro, e as outras ferramentas rolam na coluna */}
        <div {...(temAbas ? subabas.panel(ativa) : {})} className="lg:flex lg:flex-1 lg:shrink-0 lg:flex-col">
          {children}
        </div>
      </div>
      <div ref={medirAFaixa} className="sticky top-0 z-20 order-first shrink-0 border-b border-[var(--line)] bg-[var(--bg)] lg:static lg:order-none lg:w-19.5 lg:self-stretch lg:overflow-y-auto lg:border-b-0 lg:bg-transparent">
        {aparelhos && (
          <div
            className={
              aparelhosNoPe
                ? 'fixed inset-x-0 bottom-0 z-10 flex justify-center border-t border-[var(--line)] bg-[var(--bg)] px-2 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]'
                : 'px-2 py-2.5'
            }
          >
            {aparelhos}
          </div>
        )}
        <div
          {...abas.tablist}
          aria-label="Ferramentas"
          className="flex border-t border-[var(--line)] p-1 lg:flex-col lg:gap-1 lg:border-t-0 lg:px-px lg:py-2"
        >
          {grupos.map(({ id, rotulo, descricao, Icone }) => {
            // Abaixo de lg o painel não fecha: a ferramenta guardada no computador segue marcada
            const aberta = id === grupoAtivo && !(largo && recolhido);
            const alerta = (id === 'preparar' && faltaAlgo) || (id === 'pessoas' && alguemEspera);
            return (
              <button
                key={id}
                type="button"
                {...abas.tab(id)}
                aria-selected={aberta}
                onClick={() => (aberta && largo ? recolher() : escolherGrupo(id))}
                title={aberta && largo ? 'Fechar a ferramenta' : descricao}
                className={`relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-medium leading-3.5 transition-colors duration-150 cursor-pointer max-[22.4rem]:flex-auto lg:min-h-15.5 lg:flex-none ${
                  aberta
                    ? 'border-[var(--sel-line)] bg-[var(--sel)] text-[var(--ink-hi)]'
                    : 'border-transparent text-[var(--ink-lo)] hover:bg-[var(--panel)] hover:text-[var(--ink-hi)]'
                }`}
              >
                <span className="relative inline-flex">
                  <Icone size={20} aria-hidden="true" />
                  {(alerta || (id === 'pessoas' && pessoasNaSala > 0)) && (
                    <span aria-hidden="true" className={`absolute left-full -top-1.5 ml-0.5 whitespace-nowrap text-xs leading-none tabular-nums ${alerta ? 'text-[var(--aviso)]' : ''}`}>
                      {alerta && '▲'}
                      {id === 'pessoas' && pessoasNaSala}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{rotulo}</span>
                {id === 'preparar' && faltaAlgo && <span className="sr-only">, falta algo</span>}
                {id === 'pessoas' && pessoasNaSala > 0 && <span className="sr-only">
                    , {pessoasNaSala} na sala{alguemEspera && ', alguém espera no bastidor'}
                  </span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
