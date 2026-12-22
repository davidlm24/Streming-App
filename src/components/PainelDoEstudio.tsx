import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { Eye, Layers, ListChecks, MessageSquare, PanelRightClose, PanelRightOpen, Presentation, Users } from 'lucide-react';
import { BotaoDeIcone } from './ui/BotaoDeIcone';
import { Button } from './ui/Button';
import { useTabs } from './ui/Tabs';

/** As ferramentas, pelo id de sempre: o estúdio, os atalhos e os testes falam nelas. */
export type Ferramenta = 'preparar' | 'chat' | 'convidados' | 'graficos' | 'roteiro' | 'qr' | 'midia' | 'camera' | 'audio';

export type GrupoDeFerramentas = 'preparar' | 'pessoas' | 'apresentar' | 'personalizar' | 'conversa';

/**
 * As nove ferramentas em cinco grupos de tarefa (fase 5 do redesenho): o que
 * se faz antes, com quem, o que se mostra, como fica e com quem se fala. Nove
 * botões lado a lado disputavam a borda; cinco cabem e se leem. Dentro de um
 * grupo com mais de uma ferramenta, uma fileira de abas troca entre elas.
 */
export const GRUPOS: {
  id: GrupoDeFerramentas;
  rotulo: string;
  descricao: string;
  Icone: typeof MessageSquare;
  ferramentas: { id: Ferramenta; rotulo: string }[];
}[] = [
  {
    id: 'preparar',
    rotulo: 'Preparar',
    descricao: 'O que está pronto e o que falta, e os ajustes da câmera e do áudio',
    Icone: ListChecks,
    ferramentas: [
      { id: 'preparar', rotulo: 'Conferir' },
      { id: 'camera', rotulo: 'Câmera' },
      { id: 'audio', rotulo: 'Áudio' },
    ],
  },
  { id: 'pessoas', rotulo: 'Pessoas', descricao: 'O link da sala, quem entrou e quem está no palco', Icone: Users, ferramentas: [{ id: 'convidados', rotulo: 'Sala' }] },
  {
    id: 'apresentar',
    rotulo: 'Apresentar',
    descricao: 'Slides em PDF, clipes de vídeo, roteiro e teleprompter',
    Icone: Presentation,
    ferramentas: [
      { id: 'midia', rotulo: 'Slides e clipes' },
      { id: 'roteiro', rotulo: 'Roteiro' },
    ],
  },
  {
    id: 'personalizar',
    rotulo: 'Personalizar',
    descricao: 'Banner, ticker, logo, cronômetro, cor, fundo e a oferta com QR code',
    Icone: Layers,
    ferramentas: [
      { id: 'graficos', rotulo: 'Gráficos' },
      { id: 'qr', rotulo: 'Oferta (QR code)' },
    ],
  },
  { id: 'conversa', rotulo: 'Conversa', descricao: 'O chat do estúdio', Icone: MessageSquare, ferramentas: [{ id: 'chat', rotulo: 'Chat' }] },
];

export const grupoDa = (ferramenta: Ferramenta): GrupoDeFerramentas => GRUPOS.find((g) => g.ferramentas.some((f) => f.id === ferramenta))!.id;

// Preparar, e não o Chat: no ensaio o chat está sempre vazio, e o que o
// operador precisa ver ao entrar é o que falta (câmera, microfone, canais)
export const FERRAMENTA_INICIAL: Ferramenta = 'preparar';

/**
 * A coluna da direita do console: o painel da ferramenta aberta e, na borda,
 * os cinco grupos de ferramentas.
 *
 * Era um trilho de onze botões em caixa alta com 7 e 8px, azul no atual,
 * mais um "SMART" que, durante a "live", escondia tudo menos o chat. Saíram
 * as abas de agenda (agendar é em Webinars), de audiência (só se enchia com
 * um botão de usuário de teste) e de ajustes, que misturava o que já está na
 * bandeja com transmissão, gravação e OBS que ainda não existem. Na fase 2
 * saiu Extras (chat flutuante, lousa e captura, que não chegavam ao
 * programa ou não mostravam o palco), e Estilo virou Câmera.
 *
 * No desktop o painel recolhe e fica só a lista, para os monitores ganharem
 * a largura; escolher uma ferramenta com ele recolhido o abre de novo.
 */
/** Telas largas (lg): os grupos em coluna, na borda. Abaixo, em fileira, sobre o painel. */
function useLargo() {
  const consulta = '(min-width: 1024px)';
  const [largo, setLargo] = useState(() => typeof window !== 'undefined' && window.matchMedia(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const mudar = () => setLargo(m.matches);
    m.addEventListener('change', mudar);
    return () => m.removeEventListener('change', mudar);
  }, []);
  return largo;
}

export function PainelDoEstudio({
  ativa,
  onEscolher,
  onVerPreview,
  rotuloVerPreview = 'Ver preview',
  botaoVerPreviewRef,
  recolhido,
  onRecolher,
  pessoasNaSala = 0,
  children,
}: {
  ativa: Ferramenta;
  onEscolher: (ferramenta: Ferramenta) => void;
  onVerPreview: () => void;
  /** Com o monitor único, o botão leva a ele: 'Ver o programa'. */
  rotuloVerPreview?: string;
  botaoVerPreviewRef: Ref<HTMLButtonElement>;
  recolhido: boolean;
  onRecolher: () => void;
  /** Quantos convidados estão na sala: o número vai na aba Pessoas, que pode estar fechada quando alguém entra. */
  pessoasNaSala?: number;
  children: ReactNode;
}) {
  const grupoAtivo = grupoDa(ativa);
  // A última ferramenta aberta em cada grupo: voltar a um grupo volta a ela
  const ultimaDoGrupo = useRef(new Map<GrupoDeFerramentas, Ferramenta>());
  ultimaDoGrupo.current.set(grupoAtivo, ativa);
  const escolherGrupo = (grupo: GrupoDeFerramentas) =>
    onEscolher(ultimaDoGrupo.current.get(grupo) ?? GRUPOS.find((g) => g.id === grupo)!.ferramentas[0].id);

  const largo = useLargo();
  const abas = useTabs('estudio-grupos', GRUPOS.map((g) => g.id), grupoAtivo, escolherGrupo, largo ? 'vertical' : 'horizontal');
  const grupo = GRUPOS.find((g) => g.id === grupoAtivo)!;
  const subabas = useTabs('estudio-ferramentas', grupo.ferramentas.map((f) => f.id), ativa, onEscolher, 'horizontal');

  return (
    // No desktop, a coluna tem a altura do console, o painel rola por dentro e
    // os grupos ficam na borda direita. Abaixo de lg (celular), os cinco
    // grupos viram uma fileira presa no alto, sobre o painel: uma ferramenta
    // por vez, com a largura inteira da tela para ela.
    <div className="flex flex-col lg:h-full lg:min-h-0 lg:flex-row">
      <div
        {...abas.panel(grupoAtivo)}
        className={`min-w-0 flex-1 lg:overflow-y-auto lg:border-r lg:border-[var(--line)] ${recolhido ? 'lg:hidden' : 'lg:flex lg:flex-col'}`}
      >
        <div className="sticky top-16 z-10 bg-[var(--surface)] lg:top-0">
          <div className="border-b border-[var(--line)] px-4 py-1 lg:hidden">
            <Button
              ref={botaoVerPreviewRef}
              variant="ghost"
              size="sm"
              icon={<Eye size={16} aria-hidden="true" />}
              onClick={onVerPreview}
              className="min-h-11 w-full"
            >
              {rotuloVerPreview}
            </Button>
          </div>
          {grupo.ferramentas.length > 1 && (
            <div {...subabas.tablist} aria-label={grupo.rotulo} className="flex gap-5 border-b border-[var(--line)] px-4">
              {grupo.ferramentas.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  {...subabas.tab(f.id)}
                  onClick={() => onEscolher(f.id)}
                  className={`min-h-11 text-xs transition-colors duration-150 cursor-pointer ${
                    f.id === ativa
                      ? 'font-semibold text-[var(--ink-hi)] shadow-[inset_0_-2px_0_var(--acento)]'
                      : 'text-[var(--ink-lo)] hover:text-[var(--ink-hi)]'
                  }`}
                >
                  {f.rotulo}
                </button>
              ))}
            </div>
          )}
        </div>
        {/* Cresce até o pé da coluna, mas nunca encolhe: o chat precisa de uma
            altura para rolar por dentro, e as outras ferramentas rolam na coluna */}
        <div {...(grupo.ferramentas.length > 1 ? subabas.panel(ativa) : {})} className="lg:flex lg:flex-1 lg:shrink-0 lg:flex-col">
          {children}
        </div>
      </div>
      {/* A tablist só tem abas: o botão de recolher fica ao lado dela, no mesmo trilho */}
      <div className="sticky top-0 z-20 order-first flex h-16 shrink-0 border-b border-[var(--line)] bg-[var(--surface)] p-1 lg:static lg:order-none lg:h-auto lg:w-24 lg:flex-col lg:self-stretch lg:overflow-y-auto lg:border-b-0 lg:p-1.5">
        <div {...abas.tablist} aria-label="Ferramentas" className="grid flex-1 grid-cols-5 gap-1 lg:flex lg:flex-none lg:flex-col">
          {GRUPOS.map(({ id, rotulo, descricao, Icone }) => {
            const atual = id === grupoAtivo;
            return (
              <button
                key={id}
                type="button"
                {...abas.tab(id)}
                onClick={() => escolherGrupo(id)}
                title={descricao}
                className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-0 text-xs lg:px-1 transition-colors duration-150 cursor-pointer ${
                  atual ? 'bg-[var(--fill-2)] font-medium text-[var(--ink-hi)]' : 'text-[var(--ink-lo)] hover:bg-[var(--fill)] hover:text-[var(--ink-hi)]'
                }`}
              >
                <span className="relative inline-flex">
                  <Icone size={18} aria-hidden="true" />
                  {id === 'pessoas' && pessoasNaSala > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-3.5 -top-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--sel)] px-1 text-xs font-medium tabular-nums leading-none text-[var(--ink-hi)] ring-1 ring-[var(--sel-line)]"
                    >
                      {pessoasNaSala}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{rotulo}</span>
                {id === 'pessoas' && pessoasNaSala > 0 && <span className="sr-only">, {pessoasNaSala} na sala</span>}
              </button>
            );
          })}
        </div>
        <span className="mt-auto hidden justify-center pt-2 lg:flex">
          <BotaoDeIcone rotulo={recolhido ? 'Abrir o painel' : 'Recolher o painel'} aria-expanded={!recolhido} onClick={onRecolher}>
            {recolhido ? <PanelRightOpen size={18} aria-hidden="true" /> : <PanelRightClose size={18} aria-hidden="true" />}
          </BotaoDeIcone>
        </span>
      </div>
    </div>
  );
}
