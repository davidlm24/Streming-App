import { useEffect, useReducer, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { PenLine, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { Banner, CantoDoPalco, StudioSceneState, TickerItem } from '../types';
import { fraseDaFalhaDoEnvio, useMidiaDoEstudio, type TipoDeImagem } from '../context/MidiaDoEstudio';
import { useDestinoDoPalco, useModoDireto } from '../context/ModoDaMesa';
import { FORMATOS } from '../lib/midiaDaConta';
import { CORES_DOS_GRAFICOS, formatarTempo, relogioParado, restanteDoRelogio, type RelogioDoCronometro } from '../lib/graficos';
import { LIMITE_DE_BANNERS, LIMITE_DE_TICKERS } from '../lib/limitesDaConta';
import { FRASE_DA_FALHA_DA_LISTA, type ListaDaConta } from '../lib/useListaDaConta';
import {
  CampoDoPainel,
  CartaoDoPalco,
  Deslizante,
  EnviarArquivo,
  EscolhaDoPainel,
  EstadoNoPalco,
  FalhaNoPainel,
  GradeDeImagens,
  NotaDaMidia,
  SecaoAvancada,
  SecaoDoPainel,
  SeletorDeCanto,
  DICA_DO_RASCUNHO,
  useCampoNoAr,
  useSetasDoGrupo,
  type ItemDaBiblioteca,
} from './PecasDoPainel';
import { AcaoDeTexto } from './ui/AcaoDeTexto';
import { Button } from './ui/Button';
import { ErroDeCampo } from './ui/ErroDeCampo';
import { Segmentado } from './ui/Segmentado';
import { Switch } from './ui/Switch';
import { useConfirm } from './ui/ConfirmDialog';

/** O que o estúdio escolheu para os gráficos do preview. O conteúdo vem das listas; o corte leva o conteúdo. */
export interface EscolhaDosGraficos {
  bannerId: string | null;
  bannerPosicao: 'embaixo' | 'em-cima';
  tickerId: string | null;
  tickerVelocidade: 'lenta' | 'normal' | 'rapida';
  tickerDirecao: 'esquerda' | 'direita';
  logo: { canto: CantoDoPalco; tamanho: number; opacidade: number };
  cronometro: { noPreview: boolean; titulo: string };
}

interface PainelGraficosProps {
  escolha: EscolhaDosGraficos;
  onEscolha: Dispatch<SetStateAction<EscolhaDosGraficos>>;
  banners: ListaDaConta<Banner>;
  tickers: ListaDaConta<TickerItem>;
  /** O que está no programa, para cada item dizer onde está. */
  programa: StudioSceneState;
  relogio: RelogioDoCronometro;
  onRelogio: (relogio: RelogioDoCronometro) => void;
}

// ── Peças da lista ─────────────────────────────────────────────────────────

/** O formulário de dois campos de um item (banner ou ticker), no lugar do cartão dele. */
function FormularioDoItem({
  campos,
  rotuloDoSalvar,
  onSalvar,
  onCancelar,
}: {
  campos: { rotulo: string; valor: string; obrigatorio?: boolean; max: number; placeholder?: string }[];
  rotuloDoSalvar: string;
  onSalvar: (valores: string[]) => void;
  onCancelar: () => void;
}) {
  const [valores, setValores] = useState(campos.map((c) => c.valor));
  const [tentou, setTentou] = useState(false);
  const faltando = campos.map((c, i) => !!c.obrigatorio && !valores[i].trim());

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setTentou(true);
    if (faltando.some(Boolean)) return;
    onSalvar(valores.map((v) => v.trim()));
  };

  return (
    <form onSubmit={enviar} className="space-y-3 rounded-2xl border border-[var(--line-ctl)] bg-[var(--panel)] p-3">
      {campos.map((campo, i) => (
        <CampoDoPainel
          key={campo.rotulo}
          rotulo={campo.rotulo}
          value={valores[i]}
          maxLength={campo.max}
          placeholder={campo.placeholder}
          autoFocus={i === 0}
          onChange={(e) => setValores((v) => v.map((x, j) => (j === i ? e.target.value : x)))}
          erro={tentou && faltando[i] ? `Escreva ${campo.rotulo.toLowerCase()} antes de salvar.` : undefined}
        />
      ))}
      <div className="flex items-center gap-4">
        <Button type="submit" variant="ghost" size="sm">
          {rotuloDoSalvar}
        </Button>
        <AcaoDeTexto tamanho="xs" onClick={onCancelar}>
          Cancelar
        </AcaoDeTexto>
      </div>
    </form>
  );
}

/** A linha de falha de uma lista da conta, com a saída. */
function FalhaDaLista({ lista }: { lista: ListaDaConta<unknown> }) {
  if (lista.situacao.tipo !== 'falhou') return null;
  return <FalhaNoPainel frase={FRASE_DA_FALHA_DA_LISTA[lista.situacao.motivo]} onTentarDeNovo={lista.tentarDeNovo} />;
}

/** Um item que a conta ainda não tem como está aqui, com a palavra e o sinal. */
function EstadoNaConta({ situacao }: { situacao: 'salvando…' | 'não salvo' | null }) {
  if (!situacao) return null;
  return situacao === 'não salvo' ? (
    // O que pede atenção sobe para a tinta alta e ganha o ícone (Regra do Erro em Tinta Alta)
    <span className="inline-flex items-center gap-1 text-[var(--ink-hi)]">
      <PenLine size={12} aria-hidden="true" />
      não salvo
    </span>
  ) : (
    <span className="text-[var(--ink-lo)]">{situacao}</span>
  );
}

type NovoGrafico = 'banner' | 'letreiro';

/** O que cada tipo de gráfico é, no formulário de criar. */
const TIPOS: Record<NovoGrafico, { dica: string; campos: Parameters<typeof FormularioDoItem>[0]['campos'] }> = {
  banner: {
    dica: 'Título e subtítulo, embaixo ou em cima da imagem.',
    campos: [
      { rotulo: 'Título', valor: '', obrigatorio: true, max: 80, placeholder: 'Ana Souza' },
      { rotulo: 'Subtítulo (opcional)', valor: '', max: 80, placeholder: 'Fotógrafa' },
    ],
  },
  letreiro: {
    dica: 'Uma faixa de texto que passa no pé da imagem.',
    campos: [
      { rotulo: 'Texto', valor: '', obrigatorio: true, max: 200, placeholder: 'Inscrições abertas até sexta' },
      { rotulo: 'Selo (opcional)', valor: '', max: 20, placeholder: 'Aviso' },
    ],
  },
};

// ── O painel ───────────────────────────────────────────────────────────────

/**
 * Os gráficos do palco: os banners, os letreiros e o cronômetro, um cartão e
 * um interruptor para cada (estúdio v5). No modo direto o interruptor já é o
 * programa; na mesa de corte ele é o preview, e o cartão diz onde o gráfico
 * está. Um banner e um letreiro por vez: ligar um desliga o outro do tipo.
 *
 * Eram três abas (Texto, Marca, Fundo) dentro da aba, com uma seção de
 * formulário para cada tipo e uma frase no alto dizendo o que estava em uso.
 * O logo, a cor e o fundo se escolhem uma vez: foram para a aba Marca.
 */
export function PainelGraficos({ escolha, onEscolha, banners, tickers, programa, relogio, onRelogio }: PainelGraficosProps) {
  const direto = useModoDireto();
  const destino = useDestinoDoPalco();
  // Sempre a partir do estado atual: dois cliques no mesmo quadro não se desfazem
  const mudar = (parcial: Partial<EscolhaDosGraficos>) => onEscolha((atual) => ({ ...atual, ...parcial }));
  // O título do cronômetro vai ao ar com ele: no modo direto, só no Enter ou ao sair do campo
  const { texto: _tc, pendente: tituloDoCronometroPendente, ...propsDoTituloDoCronometro } = useCampoNoAr(escolha.cronometro.titulo, (titulo) =>
    onEscolha((atual) => ({ ...atual, cronometro: { ...atual.cronometro, titulo } })),
  );
  const confirmar = useConfirm();
  /** O id do banner ou do letreiro em edição. */
  const [editando, setEditando] = useState<string | null>(null);
  const [criando, setCriando] = useState<NovoGrafico | null>(null);
  const [ajustandoOCronometro, setAjustandoOCronometro] = useState(false);

  const excluirComConfirmacao = async (titulo: string, rotulo: string, excluir: () => void) => {
    const ok = await confirmar({
      title: titulo,
      description: direto ? 'Sai da lista do estúdio. Se estiver no programa, sai dele agora.' : 'Sai da lista do estúdio. Se estiver no programa, continua lá até o próximo corte.',
      confirmLabel: rotulo,
      destructive: true,
    });
    if (ok) excluir();
  };
  const naConta = (lista: ListaDaConta<unknown>, id: string) =>
    !lista.naoSalvos.has(id) ? null : lista.situacao.tipo === 'salvando' ? 'salvando…' : 'não salvo';

  const andando = relogio.fimEm !== null;
  // Enquanto o relógio anda, o painel anda com ele: sem isso o título ficava no
  // número de quando o painel abriu, e "Pausar" gravava esse número no programa
  const [, bater] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!andando) return;
    const id = window.setInterval(bater, 250);
    return () => window.clearInterval(id);
  }, [andando]);
  const restante = restanteDoRelogio(relogio);
  // A duração só troca com o relógio zerado: trocar no meio da contagem
  // zerava, sem corte, o cronômetro que estava no programa
  const emContagem = andando || restante < relogio.duracao;

  /** O estado que o interruptor não diz: onde está (só na mesa de corte) e se a conta já tem. */
  const estado = (noPrograma: boolean, noPreview: boolean, situacao: ReturnType<typeof naConta> = null) =>
    direto && !situacao ? null : <EstadoNoPalco noPrograma={!direto && noPrograma} noPreview={!direto && noPreview} extra={<EstadoNaConta situacao={situacao} />} />;
  const detalhe = (tipo: string, resto?: string) => (resto ? `${tipo} · ${resto}` : tipo);
  const acoes = (id: string, excluir: () => void) => [
    { rotulo: 'Editar', icone: <PenLine size={14} />, onSelect: () => setEditando(id) },
    { rotulo: 'Excluir…', icone: <Trash2 size={14} />, perigo: true, onSelect: excluir },
  ];

  const cheio = criando === 'banner' ? banners.itens.length >= LIMITE_DE_BANNERS : criando === 'letreiro' && tickers.itens.length >= LIMITE_DE_TICKERS;

  return (
    <div className="flex flex-col gap-2 pb-3">
      <ul aria-label="Gráficos" className="flex flex-col gap-2 px-3">
        {banners.itens.map((banner) => (
          <li key={banner.id}>
            {editando === banner.id ? (
              <FormularioDoItem
                campos={[
                  { rotulo: 'Título', valor: banner.text, obrigatorio: true, max: 80 },
                  { rotulo: 'Subtítulo (opcional)', valor: banner.subtitle ?? '', max: 80 },
                ]}
                rotuloDoSalvar="Salvar o banner"
                onSalvar={([text, subtitle]) => {
                  banners.salvar({ ...banner, text, subtitle });
                  setEditando(null);
                }}
                onCancelar={() => setEditando(null)}
              />
            ) : (
              <CartaoDoPalco
                titulo={banner.text}
                detalhe={detalhe('Banner', banner.subtitle)}
                estado={estado(programa.graficos.banner?.id === banner.id, escolha.bannerId === banner.id, naConta(banners, banner.id))}
                interruptor={
                  <Switch
                    rotulo={`Mostrar o banner "${banner.text}" no ${destino}`}
                    checked={escolha.bannerId === banner.id}
                    onChange={(liga) => mudar({ bannerId: liga ? banner.id : null })}
                  />
                }
                acoes={acoes(banner.id, () =>
                  void excluirComConfirmacao(`Excluir o banner "${banner.text}"?`, 'Excluir o banner', () => {
                    if (escolha.bannerId === banner.id) mudar({ bannerId: null });
                    banners.excluir(banner.id);
                  }),
                )}
              />
            )}
          </li>
        ))}

        {tickers.itens.map((ticker) => (
          <li key={ticker.id}>
            {editando === ticker.id ? (
              <FormularioDoItem
                campos={[
                  { rotulo: 'Texto', valor: ticker.text, obrigatorio: true, max: 200 },
                  { rotulo: 'Selo (opcional)', valor: ticker.badgeText ?? '', max: 20 },
                ]}
                rotuloDoSalvar="Salvar o letreiro"
                onSalvar={([text, badgeText]) => {
                  tickers.salvar({ ...ticker, text, badgeText });
                  setEditando(null);
                }}
                onCancelar={() => setEditando(null)}
              />
            ) : (
              <CartaoDoPalco
                titulo={ticker.text}
                detalhe={detalhe('Letreiro', ticker.badgeText)}
                estado={estado(programa.graficos.ticker?.id === ticker.id, escolha.tickerId === ticker.id, naConta(tickers, ticker.id))}
                interruptor={
                  <Switch
                    rotulo={`Mostrar o letreiro "${ticker.text}" no ${destino}`}
                    checked={escolha.tickerId === ticker.id}
                    onChange={(liga) => mudar({ tickerId: liga ? ticker.id : null })}
                  />
                }
                acoes={acoes(ticker.id, () =>
                  void excluirComConfirmacao('Excluir este letreiro?', 'Excluir o letreiro', () => {
                    if (escolha.tickerId === ticker.id) mudar({ tickerId: null });
                    tickers.excluir(ticker.id);
                  }),
                )}
              />
            )}
          </li>
        ))}

        <li>
          <CartaoDoPalco
            titulo={`${escolha.cronometro.titulo.trim() || 'Contagem de'} ${formatarTempo(restante)}`}
            detalhe="Cronômetro"
            estado={estado(!!programa.graficos.cronometro, escolha.cronometro.noPreview)}
            interruptor={
              <Switch
                rotulo={`Mostrar o cronômetro no ${destino}`}
                checked={escolha.cronometro.noPreview}
                onChange={(noPreview) => mudar({ cronometro: { ...escolha.cronometro, noPreview } })}
              />
            }
            acoes={[{ rotulo: ajustandoOCronometro ? 'Fechar os ajustes' : 'Ajustar', icone: <SlidersHorizontal size={14} />, onSelect: () => setAjustandoOCronometro((a) => !a) }]}
          >
            {/* O relógio aparece quando importa: no palco, em contagem ou ajustando */}
            {(!!programa.graficos.cronometro || escolha.cronometro.noPreview || emContagem || ajustandoOCronometro) && (
              <>
                <div className="flex items-center gap-2">
                  {andando ? (
                    <Button variant="ghost" size="sm" onClick={() => onRelogio({ ...relogio, fimEm: null, restante: restanteDoRelogio(relogio) })} className="flex-1 max-lg:min-h-11">
                      Pausar
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-disabled={restante <= 0 || undefined}
                      onClick={() => restante > 0 && onRelogio({ ...relogio, fimEm: Date.now() + restante * 1000 })}
                      className="flex-1 max-lg:min-h-11"
                    >
                      {restante < relogio.duracao ? 'Continuar' : 'Iniciar'}
                    </Button>
                  )}
                  {/* Focável mesmo sem o que zerar: `disabled` jogaria o foco no <body> logo depois do clique */}
                  <Button variant="quiet" size="sm" aria-disabled={!emContagem || undefined} onClick={() => emContagem && onRelogio(relogioParado(relogio.duracao))} className="max-lg:min-h-11">
                    Zerar
                  </Button>
                </div>
                {ajustandoOCronometro && (
                  <>
                    <CampoDoPainel
                      rotulo="Título (opcional)"
                      placeholder="Começamos em"
                      maxLength={40}
                      {...propsDoTituloDoCronometro}
                      dica={tituloDoCronometroPendente ? DICA_DO_RASCUNHO : undefined}
                    />
                    <EscolhaDoPainel rotulo="Duração, em minutos">
                      <Segmentado
                        rotulo="Duração do cronômetro, em minutos"
                        largura="cheia"
                        opcoes={[
                          { valor: '300', rotulo: '5' },
                          { valor: '600', rotulo: '10' },
                          { valor: '900', rotulo: '15' },
                          { valor: '1800', rotulo: '30' },
                        ]}
                        valor={String(relogio.duracao)}
                        onChange={(v) => onRelogio(relogioParado(Number(v)))}
                        desativado={emContagem}
                      />
                      {emContagem && <p className="mt-1 text-xs text-[var(--ink-lo)]">Zere o cronômetro para trocar a duração.</p>}
                    </EscolhaDoPainel>
                    {!direto && <p className="text-pretty text-xs text-[var(--ink-lo)]">O relógio anda nos dois monitores na hora; o corte leva o cronômetro e o título.</p>}
                  </>
                )}
              </>
            )}
          </CartaoDoPalco>
        </li>
      </ul>

      <div className="flex flex-col gap-2 px-3 pb-2">
        <FalhaDaLista lista={banners} />
        <FalhaDaLista lista={tickers} />
        {criando ? (
          <div className="flex flex-col gap-2">
            <Segmentado
              rotulo="Tipo do gráfico"
              largura="cheia"
              opcoes={[
                { valor: 'banner', rotulo: 'Banner' },
                { valor: 'letreiro', rotulo: 'Letreiro' },
              ]}
              valor={criando}
              onChange={(tipo) => setCriando(tipo)}
            />
            <p className="px-1 text-pretty text-xs text-[var(--ink-lo)]">{TIPOS[criando].dica}</p>
            {/* O banco recusa a lista grande demais: melhor saber antes de escrever que depois */}
            {cheio ? (
              <p className="px-1 text-pretty text-xs text-[var(--ink-hi)]">
                {criando === 'banner'
                  ? `A sua conta guarda até ${LIMITE_DE_BANNERS} banners, e já tem todos. Exclua um que não usa para criar outro.`
                  : `A sua conta guarda até ${LIMITE_DE_TICKERS} letreiros, e já tem todos. Exclua um que não usa para criar outro.`}{' '}
                <AcaoDeTexto tamanho="xs" sublinhada onClick={() => setCriando(null)}>
                  Fechar
                </AcaoDeTexto>
              </p>
            ) : (
              <FormularioDoItem
                key={criando}
                campos={TIPOS[criando].campos}
                rotuloDoSalvar={criando === 'banner' ? 'Salvar o banner' : 'Salvar o letreiro'}
                onSalvar={([texto, segundo]) => {
                  if (criando === 'banner') banners.salvar({ id: `banner-${Date.now()}`, text: texto, subtitle: segundo });
                  else tickers.salvar({ id: `ticker-${Date.now()}`, text: texto, badgeText: segundo });
                  setCriando(null);
                }}
                onCancelar={() => setCriando(null)}
              />
            )}
          </div>
        ) : (
          <Button variant="ghost" onClick={() => setCriando('banner')} icon={<Plus size={18} aria-hidden="true" />} className="min-h-11 w-full">
            Novo gráfico
          </Button>
        )}
      </div>

      <SecaoAvancada resumo="Onde o banner fica e como o letreiro anda">
        <div className="flex flex-col gap-3 px-4 pb-4">
          <EscolhaDoPainel rotulo="Posição do banner">
            <Segmentado
              rotulo="Posição do banner"
              largura="cheia"
              opcoes={[
                { valor: 'embaixo', rotulo: 'Embaixo' },
                { valor: 'em-cima', rotulo: 'Em cima' },
              ]}
              valor={escolha.bannerPosicao}
              onChange={(bannerPosicao) => mudar({ bannerPosicao })}
            />
          </EscolhaDoPainel>
          <EscolhaDoPainel rotulo="Velocidade do letreiro">
            <Segmentado
              rotulo="Velocidade do letreiro"
              largura="cheia"
              opcoes={[
                { valor: 'lenta', rotulo: 'Lenta' },
                { valor: 'normal', rotulo: 'Normal' },
                { valor: 'rapida', rotulo: 'Rápida' },
              ]}
              valor={escolha.tickerVelocidade}
              onChange={(tickerVelocidade) => mudar({ tickerVelocidade })}
            />
          </EscolhaDoPainel>
          <EscolhaDoPainel rotulo="O letreiro anda para a">
            <Segmentado
              rotulo="Sentido do letreiro"
              largura="cheia"
              opcoes={[
                { valor: 'esquerda', rotulo: 'Esquerda' },
                { valor: 'direita', rotulo: 'Direita' },
              ]}
              valor={escolha.tickerDirecao}
              onChange={(tickerDirecao) => mudar({ tickerDirecao })}
            />
          </EscolhaDoPainel>
        </div>
      </SecaoAvancada>
    </div>
  );
}

/**
 * A marca: o logo, a cor dos gráficos, o fundo e a sobreposição. É o que se
 * escolhe uma vez e fica; o que se liga e desliga durante a live está em
 * Gráficos.
 */
export function PainelDaMarca({
  escolha,
  onEscolha,
  programa,
  cor,
  onCor,
}: Pick<PainelGraficosProps, 'escolha' | 'onEscolha' | 'programa'> & { cor: string; onCor: (cor: string) => void }) {
  const direto = useModoDireto();
  const destino = useDestinoDoPalco();
  const mudar = (parcial: Partial<EscolhaDosGraficos>) => onEscolha((atual) => ({ ...atual, ...parcial }));
  const confirmar = useConfirm();
  const midia = useMidiaDoEstudio();
  // O erro do envio aparece embaixo do botão que enviou, e o botão é a nova tentativa
  const erroDoEnvio = (tipo: TipoDeImagem) =>
    midia.falhaDoEnvio?.tipo === tipo ? (
      <ErroDeCampo id={`erro-do-envio-${tipo}`}>{fraseDaFalhaDoEnvio(tipo, midia.falhaDoEnvio.motivo)}</ErroDeCampo>
    ) : null;
  // O envio de uma imagem, no fim da seção: o botão, a falha e onde o arquivo fica
  const envioDeImagem = (tipo: TipoDeImagem, rotulo: string) => (
    <>
      <EnviarArquivo
        rotulo={rotulo}
        aceita={FORMATOS[tipo].join(',')}
        progresso={midia.enviando[tipo]}
        onArquivo={(arquivo) => void midia.enviar(tipo, arquivo)}
      />
      {erroDoEnvio(tipo)}
      {/* A lista que não abriu é uma falha só: aparece na primeira seção */}
      <NotaDaMidia tipo={tipo} anunciaFalha={tipo === 'logo'} />
    </>
  );
  // Excluir a imagem escolhida também a tira do preview (a biblioteca desfaz a escolha)
  const excluirImagem = async (item: ItemDaBiblioteca, rotulo: string) => {
    const ok = await confirmar({
      title: `Excluir ${item.nome}?`,
      description: `O arquivo sai da sua conta, em todos os aparelhos. Se estiver no programa, ${direto ? 'sai dele agora' : 'continua lá até o próximo corte'}.`,
      confirmLabel: rotulo,
      destructive: true,
    });
    if (ok) void midia.excluir(item.id);
  };

  const indiceDaCor = CORES_DOS_GRAFICOS.findIndex((c) => c.cor.toLowerCase() === cor.toLowerCase());
  const setasDaCor = useSetasDoGrupo(CORES_DOS_GRAFICOS.length, indiceDaCor, (i) => onCor(CORES_DOS_GRAFICOS[i].cor));

  return (
    <div className="pb-6">
      {/* ── Logo ── */}
      <SecaoDoPainel titulo="Logo" dica="Uma imagem num canto. PNG com fundo transparente fica melhor.">
        <GradeDeImagens
          rotulo={`Logo no ${destino}`}
          itens={midia.itens.logo}
          selecionada={midia.ativas.logo}
          noPrograma={programa.graficos.logo?.url ?? ''}
          textoDoNenhum="Nenhum"
          onSelecionar={(url) => midia.escolher('logo', url)}
          onExcluir={(item) => excluirImagem(item, 'Excluir o logo')}
        />
        {midia.ativas.logo && (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[var(--ink)]">Canto</span>
              <SeletorDeCanto
                rotulo="Canto do logo"
                valor={escolha.logo.canto}
                onChange={(canto) => mudar({ logo: { ...escolha.logo, canto } })}
              />
            </div>
            <Deslizante
              rotulo="Tamanho"
              valor={escolha.logo.tamanho}
              min={4}
              max={30}
              medida={`${escolha.logo.tamanho}% da largura`}
              onChange={(tamanho) => mudar({ logo: { ...escolha.logo, tamanho } })}
            />
            <Deslizante
              rotulo="Opacidade"
              valor={Math.round(escolha.logo.opacidade * 100)}
              min={20}
              max={100}
              passo={5}
              medida={`${Math.round(escolha.logo.opacidade * 100)}%`}
              onChange={(v) => mudar({ logo: { ...escolha.logo, opacidade: v / 100 } })}
            />
          </>
        )}
        {envioDeImagem('logo', 'Enviar logo')}
      </SecaoDoPainel>

      {/* ── Cor dos gráficos ── */}
      <SecaoDoPainel
        titulo="Cor dos gráficos"
        dica="Na borda do card da câmera, no subtítulo do banner, no selo do letreiro, no preço do QR code e no cronômetro."
      >
        <div className="space-y-2">
          <div role="radiogroup" aria-label="Cor dos gráficos" className="grid grid-cols-6 gap-1">
            {CORES_DOS_GRAFICOS.map((opcao, i) => {
              const marcada = i === indiceDaCor;
              return (
                <button
                  key={opcao.cor}
                  {...setasDaCor(i)}
                  type="button"
                  role="radio"
                  aria-checked={marcada}
                  aria-label={opcao.nome}
                  title={opcao.nome}
                  onClick={() => onCor(opcao.cor)}
                  className={`flex aspect-square w-full items-center justify-center rounded-xl border transition-colors duration-150 cursor-pointer ${
                    marcada ? 'border-[var(--sel-line)] ring-1 ring-[var(--sel-line)]' : 'border-transparent hover:border-[var(--line-ctl)]'
                  }`}
                >
                  <span aria-hidden="true" className="size-7 rounded-lg border border-[var(--line-ctl)]" style={{ background: opcao.cor }} />
                </button>
              );
            })}
          </div>
          <label
            className={`envio flex h-11 w-fit items-center gap-2 rounded-xl border px-3 text-xs text-[var(--ink)] cursor-pointer hover:bg-[var(--panel)] ${
              indiceDaCor < 0 ? 'border-[var(--sel-line)] ring-1 ring-[var(--sel-line)]' : 'border-[var(--line-ctl)]'
            }`}
          >
            <span aria-hidden="true" className="size-4 rounded border border-[var(--line-ctl)]" style={{ background: cor }} />
            Outra cor
            <input type="color" value={cor} onChange={(e) => onCor(e.target.value)} className="sr-only" />
          </label>
        </div>
      </SecaoDoPainel>

      {/* ── Fundo ── */}
      <SecaoDoPainel
        titulo="Fundo"
        dica="Aparece atrás da câmera com o croma ligado e nas margens da cena lado a lado."
      >
        <GradeDeImagens
          rotulo={`Fundo no ${destino}`}
          itens={midia.itens.fundo}
          selecionada={midia.ativas.fundo}
          noPrograma={programa.activeBackground ?? ''}
          textoDoNenhum="Nenhum"
          onSelecionar={(url) => midia.escolher('fundo', url)}
          onExcluir={(item) => excluirImagem(item, 'Excluir o fundo')}
        />
        {envioDeImagem('fundo', 'Enviar fundo')}
      </SecaoDoPainel>

      {/* ── Sobreposição ── */}
      <SecaoDoPainel
        titulo="Sobreposição"
        dica="Uma moldura por cima das fontes. Use um PNG 16:9 com o meio transparente."
      >
        <GradeDeImagens
          rotulo={`Sobreposição no ${destino}`}
          itens={midia.itens.sobreposicao}
          selecionada={midia.ativas.sobreposicao}
          noPrograma={programa.activeOverlay ?? ''}
          textoDoNenhum="Nenhuma"
          onSelecionar={(url) => midia.escolher('sobreposicao', url)}
          onExcluir={(item) => excluirImagem(item, 'Excluir a sobreposição')}
        />
        {envioDeImagem('sobreposicao', 'Enviar sobreposição')}
      </SecaoDoPainel>
    </div>
  );
}
